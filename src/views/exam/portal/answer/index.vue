<!-- 全屏考场 -->
<script lang="ts" setup>
import type {
  ExamPortalAnswerEnterQuestionRespVO,
  ExamPortalAnswerEnterRespVO,
  ExamPortalAnswerNoticeRespVO,
  ExamPortalAnswerStateRespVO
} from '@/api/exam/portal/answer'

import { useFullscreen } from '@vueuse/core'

import {
  enterAnswer,
  heartbeat,
  playPortalAnswerAudio,
  reportSwitch,
  saveAnswerList,
  submitAnswer
} from '@/api/exam/portal/answer'
import { useUserStore } from '@/store/modules/user'
import { getTenantId } from '@/utils/auth'
import {
  ExamEventTypeEnum,
  ExamPortalAnswerResultEnum,
  ExamQuestionTypeEnum
} from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { parseId } from '@/utils'

import AnswerCard from './modules/card.vue'
import AnswerQuestion from './modules/question.vue'
import { useAnswerQueue } from './modules/use-answer-queue'
import { useAntiCopy } from './modules/use-anti-copy'
import { useSwitchMonitor } from './modules/use-switch-monitor'
import AnswerWatermark from './modules/watermark.vue'

defineOptions({ name: 'ExamPortalAnswer' })

const HEARTBEAT_MS = 30 * 1000 // 心跳间隔
const PAUSED_HEARTBEAT_MS = 10 * 1000 // 考试暂停期间的心跳间隔；更短，便于恢复后及时解锁
const VIEW_MODE_OPTIONS = [
  { label: '单题', value: 'single' },
  { label: '整卷', value: 'all' }
] // 试题展示方式选项

type AnswerPhase = 'loading' | 'error' | 'answering' | 'kicked' | 'submitted'

const route = useRoute()
const router = useRouter()
const message = useMessage() // 消息弹窗
const userStore = useUserStore()
const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()

const answerId = parseId(route.query.id) ?? 0 // 答卷编号；不合法时为 0，进入考场时提示
const phase = ref<AnswerPhase>('loading') // 考场阶段
const errorMessage = ref('') // 进入考场失败的原因
const entering = ref(false) // 是否正在进入考场
const submitting = ref(false) // 是否交卷中
const examPaused = ref(false) // 考试是否已暂停；暂停期间锁定作答，不计时、不保存、不交卷
const online = ref(navigator.onLine) // 网络是否正常
const paper = ref<ExamPortalAnswerEnterRespVO>() // 考试与试题
const currentId = ref<number>() // 当前试题编号
const viewMode = ref<'single' | 'all'>('single') // 单题或整卷
const cardVisible = ref(false) // 小屏幕的答题卡弹窗
const now = ref(0) // 当前的服务器时间
const deadline = ref(0) // 截止时间
const switchCount = ref(0) // 切屏次数
const maxSwitchCount = ref(0) // 切屏上限；0 表示只记录
const notices = ref<ExamPortalAnswerNoticeRespVO[]>([]) // 等待考生查看的监考通知
const noticeIds = new Set<number>() // 已弹出过的监考通知编号；考场状态会重复返回最近的通知
let sessionToken: string | undefined // 会话令牌；单设备作答时，其它设备进入后失效
let clockOffset = 0 // 服务器时间与 performance.now() 的差值，不受修改本机时间影响
let autoSubmitCount = 0 // 自动交卷的重试次数
let clockTimer: number | undefined
let heartbeatTimer: number | undefined
let submitTimer: number | undefined
let unmounted = false // 是否已离开考场；离开后，未完成的请求不再更新状态、安排心跳与自动交卷

const {
  answers,
  dirtyCount,
  saving,
  failed,
  init: initQueue,
  change,
  flush,
  flushAll,
  pause,
  resume,
  clear
} = useAnswerQueue(
  `exam:answer:${getTenantId()}:${userStore.getUser.id}:${answerId}`,
  async (items) => {
    const token = sessionToken
    const data = await saveAnswerList({ answerId, sessionToken: token, items })
    // 等待期间已重新进入考场，由新的会话重新保存
    if (token !== sessionToken) {
      return false
    }
    if (!unmounted) {
      online.value = true
      handleState(data)
    }
    // 考试暂停期间，服务器不会保存作答，保留到恢复后再保存
    return data.result === ExamPortalAnswerResultEnum.OK && !data.paused
  }
)
const { flush: flushSwitch } = useSwitchMonitor(
  () => phase.value === 'answering' && !submitting.value && !examPaused.value,
  handleSwitch
)
useAntiCopy(
  () => phase.value === 'answering' && !!paper.value?.forbidCopy,
  () => message.warning('本场考试禁止复制、右键与相关快捷键')
)

const questions = computed(() => paper.value?.questions ?? [])
const currentIndex = computed(() =>
  questions.value.findIndex((question) => question.id === currentId.value)
)
const visibleQuestions = computed(() =>
  viewMode.value === 'all'
    ? questions.value
    : questions.value.filter((question) => question.id === currentId.value)
)
const unansweredCount = computed(
  () => questions.value.filter((question) => !answers.value[question.id]?.userAnswer.length).length
)
const remainingMs = computed(() => Math.max(deadline.value - now.value, 0))
const expired = computed(
  () => phase.value === 'answering' && !examPaused.value && remainingMs.value === 0
)
const locked = computed(
  () => phase.value !== 'answering' || expired.value || submitting.value || examPaused.value
)
const countdownText = computed(() => {
  const seconds = Math.ceil(remainingMs.value / 1000)
  return [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
})
const submittable = computed(
  () => !paper.value?.minSubmitTime || now.value >= Number(paper.value.minSubmitTime)
)
const saveState = computed(() => {
  if (dirtyCount.value > 0 && (failed.value || !online.value)) {
    return {
      text: `网络异常，${dirtyCount.value} 题已存本机`,
      type: 'warning' as const
    }
  }
  if (!online.value) {
    return {
      text: '网络异常',
      type: 'warning' as const
    }
  }
  if (examPaused.value && dirtyCount.value > 0) {
    return {
      text: `${dirtyCount.value} 题已存本机`,
      type: 'warning' as const
    }
  }
  if (saving.value || dirtyCount.value > 0) {
    return {
      text: '保存中',
      type: 'info' as const
    }
  }
  return {
    text: '已保存',
    type: 'success' as const
  }
})

/** 恢复定时保存；交卷中、考试暂停时不恢复 */
function resumeSave() {
  if (phase.value === 'answering' && !submitting.value && !examPaused.value) {
    resume()
  }
}

/** 更新考场状态：校准时钟、截止时间、暂停状态、切屏次数、监考通知 */
function applyState(data: ExamPortalAnswerStateRespVO) {
  clockOffset = Number(data.serverTime) - performance.now()
  now.value = clockOffset + performance.now()
  if (data.deadlineTime) {
    deadline.value = Number(data.deadlineTime)
  }
  if (data.paused !== examPaused.value) {
    examPaused.value = data.paused
    if (data.paused) {
      pause()
    } else {
      resumeSave()
    }
    // 按新的间隔重新安排心跳，避免恢复后迟迟没有解锁
    scheduleHeartbeat()
  }
  switchCount.value = data.switchCount ?? switchCount.value
  maxSwitchCount.value = data.maxSwitchCount ?? maxSwitchCount.value
  const newNotices = (data.notices ?? []).filter((notice) => !noticeIds.has(notice.id))
  newNotices.forEach((notice) => noticeIds.add(notice.id))
  notices.value.push(...newNotices)
}

/** 处理考场状态：会话被接管、已交卷时锁定作答 */
function handleState(data: ExamPortalAnswerStateRespVO) {
  // 交卷后才收到的旧响应，不能改变考场阶段
  if (phase.value === 'submitted') {
    return
  }
  applyState(data)
  if (data.result === ExamPortalAnswerResultEnum.KICKED) {
    phase.value = 'kicked'
    clearTimers()
    pause()
  } else if (data.result === ExamPortalAnswerResultEnum.SUBMITTED) {
    void handleSubmitted()
  }
}

/** 进入考场；单设备作答时，其它设备会被踢下线 */
async function handleEnter() {
  if (!answerId) {
    errorMessage.value = '答卷编号不正确'
    phase.value = 'error'
    return
  }
  entering.value = true
  try {
    const data = await enterAnswer({ answerId })
    if (unmounted) {
      return
    }
    online.value = true
    if (data.result === ExamPortalAnswerResultEnum.SUBMITTED) {
      handleState(data)
      return
    }
    sessionToken = data.sessionToken
    initQueue(data.questions ?? [])
    paper.value = data
    currentId.value = currentId.value ?? data.questions?.[0]?.id
    applyState(data)
    phase.value = 'answering'
    resumeSave()
    scheduleHeartbeat()
  } catch (error) {
    if (unmounted) {
      return
    }
    errorMessage.value = getErrorMessage(error)
    if (phase.value === 'loading') {
      phase.value = 'error'
    } else {
      message.error(errorMessage.value)
    }
  } finally {
    entering.value = false
  }
}

/** 查询错误信息 */
function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : '操作失败，请稍后重试'
}

/** 停止心跳与自动交卷 */
function clearTimers() {
  window.clearTimeout(heartbeatTimer)
  window.clearTimeout(submitTimer)
}

/** 安排下一次心跳 */
function scheduleHeartbeat() {
  window.clearTimeout(heartbeatTimer)
  if (!unmounted && phase.value === 'answering') {
    heartbeatTimer = window.setTimeout(
      handleHeartbeat,
      examPaused.value ? PAUSED_HEARTBEAT_MS : HEARTBEAT_MS
    )
  }
}

/** 心跳：校准时钟、获取暂停状态、监考通知与补时，并补传未保存的作答与切屏 */
async function handleHeartbeat() {
  window.clearTimeout(heartbeatTimer)
  const token = sessionToken
  let data: ExamPortalAnswerStateRespVO | undefined
  try {
    data = await heartbeat({ answerId, sessionToken: token })
  } catch {
    // 网络异常时，等待下一次心跳
  }
  // 等待期间已离开考场；或已重新进入考场，新的会话有自己的心跳
  if (unmounted || token !== sessionToken) {
    return
  }
  online.value = !!data
  if (data) {
    handleState(data)
  }
  if (data?.result === ExamPortalAnswerResultEnum.OK && !data.paused) {
    void flush()
    void flushSwitch()
  }
  scheduleHeartbeat()
}

/** 上报切屏 */
async function handleSwitch() {
  const token = sessionToken
  const data = await reportSwitch({ answerId, sessionToken: token })
  // 等待期间已离开或重新进入考场
  if (unmounted || token !== sessionToken) {
    return
  }
  handleState(data)
  // 考试暂停期间，服务器不记录切屏
  if (data.result === ExamPortalAnswerResultEnum.OK && !data.paused && maxSwitchCount.value > 0) {
    message.warning(
      `已切屏 ${switchCount.value} 次，达到 ${maxSwitchCount.value} 次后将自动交卷，请勿离开考场`
    )
  }
}

/** 修改作答：选择、判断立即保存；多选、填空、简答延迟保存 */
function handleChange(question: ExamPortalAnswerEnterQuestionRespVO, userAnswer: string[]) {
  if (locked.value) {
    return
  }
  let delay = 0
  if (question.type === ExamQuestionTypeEnum.MULTIPLE) {
    delay = 300
  } else if (isInputQuestion(question)) {
    delay = 800
  }
  change(question.id, { userAnswer }, delay)
}

/** 离开输入框时，立即保存 */
function handleBlur(question: ExamPortalAnswerEnterQuestionRespVO) {
  if (isInputQuestion(question) && !failed.value) {
    void flush()
  }
}

/** 是否为需要输入文字的试题 */
function isInputQuestion(question: ExamPortalAnswerEnterQuestionRespVO) {
  return (
    question.type === ExamQuestionTypeEnum.BLANK || question.type === ExamQuestionTypeEnum.ESSAY
  )
}

/** 播放听力音频前，由服务端记录 1 次播放；返回是否允许播放 */
async function handlePlayAudio(question: ExamPortalAnswerEnterQuestionRespVO) {
  if (locked.value) {
    return false
  }
  const token = sessionToken
  try {
    const data = await playPortalAnswerAudio({
      answerId,
      sessionToken: token,
      questionId: question.id
    })
    question.audioPlayCount = data.audioPlayCount
    // 等待期间，可能已离开、重新进入考场，或已锁定作答
    return !unmounted && token === sessionToken && !locked.value
  } catch (error) {
    if (!unmounted && token === sessionToken) {
      message.error(getErrorMessage(error))
    }
    return false
  }
}

/** 切换到指定试题 */
async function handleSelect(id?: number) {
  if (!id) {
    return
  }
  currentId.value = id
  cardVisible.value = false
  if (viewMode.value === 'all') {
    await nextTick()
    document.getElementById(`exam-question-${id}`)?.scrollIntoView({ behavior: 'smooth' })
  }
}

/** 关闭监考通知 */
function handleCloseNotices() {
  notices.value = []
}

/** 交卷按钮操作 */
async function handleSubmit() {
  const tip =
    unansweredCount.value > 0
      ? `还有 ${unansweredCount.value} 题未作答，交卷后不能修改，是否确认交卷？`
      : '交卷后不能修改，是否确认交卷？'
  try {
    // 二次确认
    await message.confirm(tip)
  } catch {
    return
  }
  // 确认期间，可能已离开考场，或已到时间自动交卷
  if (!unmounted && !locked.value) {
    await submit(false)
  }
}

/** 到时间自动交卷：先通过心跳确认没有补时 */
async function handleAutoSubmit() {
  await handleHeartbeat()
  if (!unmounted && expired.value && !submitting.value) {
    await submit(true)
  }
}

/** 交卷 */
async function submit(auto: boolean) {
  submitting.value = true
  try {
    // 先保存全部作答；保存失败时不交卷，避免丢失作答
    const saved = await flushAll()
    // 等待保存期间，可能已离开考场、已交卷、被其它设备接管，或考试已暂停
    if (unmounted || phase.value !== 'answering' || examPaused.value) {
      return
    }
    if (!saved) {
      throw new Error(`还有 ${dirtyCount.value} 题作答没有保存，请检查网络后重新交卷`)
    }
    const token = sessionToken
    const data = await submitAnswer({ answerId, sessionToken: token })
    if (unmounted) {
      return
    }
    if (data.result === ExamPortalAnswerResultEnum.KICKED) {
      if (token === sessionToken) {
        handleState(data)
      }
      return
    }
    applyState(data)
    await handleSubmitted()
  } catch (error) {
    if (unmounted) {
      return
    }
    if (!auto) {
      message.error(getErrorMessage(error))
    }
    if (expired.value) {
      autoSubmitCount++
      scheduleAutoSubmit(Math.min(1000 * 2 ** autoSubmitCount, HEARTBEAT_MS))
    } else if (phase.value === 'answering') {
      // 还没有到时间，或交卷期间已补时：继续作答；考试可能刚被暂停，通过心跳同步最新状态
      void handleHeartbeat()
    }
  } finally {
    submitting.value = false
    // 交卷前已停止定时保存，没有交卷成功时需要恢复
    if (!expired.value) {
      resumeSave()
    }
  }
}

/** 安排自动交卷 */
function scheduleAutoSubmit(delay: number) {
  window.clearTimeout(submitTimer)
  submitTimer = window.setTimeout(handleAutoSubmit, delay)
}

/** 已交卷：锁定作答，并清除本机暂存 */
async function handleSubmitted() {
  // 交卷、保存、心跳可能同时返回已交卷，只处理一次
  if (phase.value === 'submitted') {
    return
  }
  phase.value = 'submitted'
  clearTimers()
  pause()
  clear()
  if (document.fullscreenElement) {
    void document.exitFullscreen()
  }
}

/** 返回我的考试 */
function handleBack() {
  void router.push({ name: 'ExamPortalExam' })
}

/** 网络恢复 */
function handleOnline() {
  online.value = true
  if (phase.value === 'answering') {
    void handleHeartbeat()
  }
}

/** 网络断开 */
function handleOffline() {
  online.value = false
}

/** 恢复可见时，立即校准时钟并补传 */
function handleVisible() {
  if (!document.hidden && phase.value === 'answering') {
    void handleHeartbeat()
  }
}

/** 有未保存的作答时，关闭页面前提醒 */
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (phase.value === 'answering' && dirtyCount.value > 0) {
    event.preventDefault()
  }
}

/** 到达截止时间时，自动交卷；补时后恢复保存 */
watch(expired, (value) => {
  if (value) {
    autoSubmitCount = 0
    scheduleAutoSubmit(0)
    return
  }
  window.clearTimeout(submitTimer)
  // 自动交卷失败时，已停止定时保存
  resumeSave()
})

/** 离开考场前提醒：离开后仍然计时；考试暂停时，恢复后继续计时 */
onBeforeRouteLeave(async () => {
  if (phase.value !== 'answering') {
    return true
  }
  try {
    await message.confirm(
      examPaused.value
        ? '考试恢复后会继续计时，是否确认离开？'
        : '离开考场后仍会继续计时，是否确认离开？'
    )
    return true
  } catch {
    return false
  }
})

/** 初始化 */
onMounted(() => {
  clockTimer = window.setInterval(() => (now.value = clockOffset + performance.now()), 500)
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  window.addEventListener('beforeunload', handleBeforeUnload)
  document.addEventListener('visibilitychange', handleVisible)
  void handleEnter()
})

/** 销毁 */
onBeforeUnmount(() => {
  unmounted = true
  window.clearInterval(clockTimer)
  clearTimers()
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  document.removeEventListener('visibilitychange', handleVisible)
  pause()
})
</script>

<template>
  <div
    v-loading="phase === 'loading'"
    class="h-100vh flex flex-col bg-[var(--el-bg-color-page)] text-[var(--el-text-color-primary)]"
  >
    <!-- 进入失败 -->
    <ElResult
      v-if="phase === 'error'"
      :sub-title="errorMessage"
      class="m-auto"
      icon="error"
      title="无法进入考场"
    >
      <template #extra>
        <ElButton :loading="entering" type="primary" @click="handleEnter">重 试</ElButton>
        <ElButton @click="handleBack">返回我的考试</ElButton>
      </template>
    </ElResult>
    <!-- 会话被接管 -->
    <ElResult
      v-else-if="phase === 'kicked'"
      :sub-title="
        dirtyCount > 0
          ? `本机还有 ${dirtyCount} 题没有保存到服务器，在此设备继续后会自动保存。`
          : '本机的作答已全部保存。'
      "
      class="m-auto"
      icon="warning"
      title="已在其它设备进入考场"
    >
      <template #extra>
        <ElButton :loading="entering" type="primary" @click="handleEnter">在此设备继续</ElButton>
        <ElButton @click="handleBack">返回我的考试</ElButton>
      </template>
    </ElResult>
    <!-- 已交卷 -->
    <ElResult
      v-else-if="phase === 'submitted'"
      class="m-auto"
      icon="success"
      sub-title="成绩公布后，可以在「我的考试」中查看。"
      title="已交卷"
    >
      <template #extra>
        <ElButton @click="handleBack">返回我的考试</ElButton>
      </template>
    </ElResult>
    <!-- 答题 -->
    <template v-else-if="paper">
      <header
        class="flex flex-wrap items-center gap-x-16px gap-y-12px border-b border-b-[var(--el-border-color-light)] border-b-solid bg-[var(--el-bg-color)] px-20px py-12px"
      >
        <div class="min-w-0 flex-1">
          <h1 class="m-0 truncate text-18px">{{ paper.examName }}</h1>
          <div class="truncate text-13px text-[var(--el-text-color-secondary)]">
            {{ paper.nickname }}
            <template v-if="paper.deptName"> · {{ paper.deptName }}</template>
          </div>
        </div>
        <ElTag :type="saveState.type" aria-live="polite" disable-transitions>
          {{ saveState.text }}
        </ElTag>
        <span :class="{ 'text-[var(--el-color-danger)]': switchCount > 0 }">
          切屏 {{ switchCount
          }}<template v-if="maxSwitchCount > 0"> / {{ maxSwitchCount }}</template>
          次
        </span>
        <span
          class="min-w-96px text-center text-22px font-bold tabular-nums"
          :class="{
            'text-[var(--el-color-danger)]': examPaused || remainingMs < 5 * 60 * 1000
          }"
          :title="examPaused ? '恢复后按暂停时长顺延' : `截止时间：${formatDateTime(deadline)}`"
        >
          {{ examPaused ? '已暂停' : countdownText }}
        </span>
        <ElButton class="!hidden max-[900px]:!inline-flex" @click="cardVisible = true">
          答题卡
        </ElButton>
        <ElButton @click="toggleFullscreen">{{ isFullscreen ? '退出全屏' : '全屏' }}</ElButton>
        <ElTooltip
          :content="`${formatDate(paper.minSubmitTime, 'HH:mm:ss')} 后可以交卷`"
          :disabled="submittable"
        >
          <span>
            <ElButton
              :disabled="locked || !submittable"
              :loading="submitting"
              type="primary"
              @click="handleSubmit"
            >
              交 卷
            </ElButton>
          </span>
        </ElTooltip>
      </header>
      <ElAlert
        v-if="expired"
        :closable="false"
        title="考试时间已到，正在自动交卷，请不要关闭页面。"
        type="warning"
      />
      <!-- 禁止复制时，题面不能选中；输入框内仍可以选中与编辑 -->
      <div
        class="relative min-h-0 flex flex-1 gap-16px px-20px py-16px max-[900px]:p-10px"
        :class="{
          'select-none [&_input]:select-text [&_textarea]:select-text': paper.forbidCopy
        }"
      >
        <!-- 考试暂停：遮住试题并锁定作答，恢复后自动消失 -->
        <div
          v-if="examPaused"
          aria-live="assertive"
          class="absolute inset-0 z-10 flex items-center justify-center bg-[var(--el-mask-color)] p-20px backdrop-blur-8px"
          role="alert"
        >
          <ElResult
            class="rounded-6px bg-[var(--el-bg-color)] shadow-lg"
            icon="warning"
            sub-title="作答已暂时锁定，请耐心等待监考老师恢复考试。暂停期间不计时，恢复后会自动解锁。"
            title="考试已暂停"
          />
        </div>
        <aside
          class="w-260px flex-none overflow-auto rounded-6px bg-[var(--el-bg-color)] p-16px max-[900px]:hidden"
        >
          <AnswerCard
            :answers="answers"
            :current-id="currentId"
            :questions="questions"
            :sections="paper.sections ?? []"
            @select="handleSelect"
          />
        </aside>
        <main
          class="min-w-0 flex-1 overflow-auto rounded-6px bg-[var(--el-bg-color)] px-24px py-20px max-[900px]:p-16px"
        >
          <div class="mb-16px flex items-center justify-between gap-12px">
            <span class="text-[var(--el-text-color-secondary)]">
              共 {{ questions.length }} 题，满分 {{ paper.fullScore }} 分，还有
              {{ unansweredCount }} 题未作答
            </span>
            <ElRadioGroup v-model="viewMode" class="flex-none !flex-nowrap" size="small">
              <ElRadioButton
                v-for="item in VIEW_MODE_OPTIONS"
                :key="item.value"
                :value="item.value"
              >
                {{ item.label }}
              </ElRadioButton>
            </ElRadioGroup>
          </div>
          <div
            v-for="question in visibleQuestions"
            :key="question.id"
            class="[&+&]:mt-24px [&+&]:border-t-1px [&+&]:border-t-[var(--el-border-color-lighter)] [&+&]:border-t-solid [&+&]:pt-24px"
          >
            <AnswerQuestion
              :answer="answers[question.id]"
              :disabled="locked"
              :offline="!online"
              :on-play-audio="() => handlePlayAudio(question)"
              :question="question"
              :total="questions.length"
              @blur="handleBlur(question)"
              @change="handleChange(question, $event)"
              @flag="change(question.id, { flagged: $event })"
            />
          </div>
          <div v-if="viewMode === 'single'" class="mt-20px flex justify-between">
            <ElButton
              :disabled="currentIndex <= 0"
              @click="handleSelect(questions[currentIndex - 1]?.id)"
            >
              上一题
            </ElButton>
            <ElButton
              :disabled="currentIndex >= questions.length - 1"
              type="primary"
              @click="handleSelect(questions[currentIndex + 1]?.id)"
            >
              下一题
            </ElButton>
          </div>
        </main>
      </div>
    </template>

    <!-- 防拍屏水印 -->
    <AnswerWatermark
      v-if="phase === 'answering' && paper?.watermarkEnabled"
      :exam-name="paper.examName"
      :nickname="paper.nickname"
      :time="formatDateTime(now)"
    />
    <!-- 小屏幕的答题卡 -->
    <Dialog v-model="cardVisible" :fullscreen="false" title="答题卡" width="90%">
      <ElScrollbar max-height="65vh">
        <AnswerCard
          v-if="paper"
          :answers="answers"
          :current-id="currentId"
          :questions="questions"
          :sections="paper.sections ?? []"
          class="p-4px"
          @select="handleSelect"
        />
      </ElScrollbar>
    </Dialog>
    <!-- 监考通知弹窗 -->
    <Dialog
      :before-close="handleCloseNotices"
      :close-on-press-escape="false"
      :fullscreen="false"
      :model-value="phase === 'answering' && notices.length > 0"
      title="监考通知"
      width="min(460px, 92vw)"
    >
      <div v-for="notice in notices" :key="notice.id" class="mb-12px">
        <div class="text-12px text-[var(--el-text-color-secondary)]">
          {{ formatDateTime(notice.createTime) }}
        </div>
        <div v-if="notice.eventType === ExamEventTypeEnum.EXTEND">
          监考老师为你增加了 {{ notice.minutes }} 分钟作答时间。
        </div>
        <div class="whitespace-pre-wrap break-words">{{ notice.message }}</div>
      </div>
      <template #footer>
        <ElButton type="primary" @click="handleCloseNotices">我知道了</ElButton>
      </template>
    </Dialog>
  </div>
</template>
