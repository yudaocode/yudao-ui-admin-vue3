<!-- 刷题：路由 /exam/portal/practice-detail?id=&mode=；id 为题库编号，仅错题重练允许不传或传 0（表示全部错题）；结束后按 history.state.back 返回来源页 -->
<script lang="ts" setup>
import type {
  ExamPortalPracticeAnswerRespVO,
  ExamPortalPracticeQuestionRespVO,
  ExamPortalPracticeStartRespVO
} from '@/api/exam/portal/practice'

import { useFullscreen } from '@vueuse/core'

import {
  answerPractice,
  getPracticeQuestion,
  selfJudgePractice,
  startPractice
} from '@/api/exam/portal/practice'
import { updateFavorite } from '@/api/exam/portal/user-question'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { useUserStore } from '@/store/modules/user'
import { getTenantId } from '@/utils/auth'
import { ExamAnswerResultEnum, ExamPracticeModeEnum, ExamQuestionTypeEnum } from '@/utils/constants'
import { parseId } from '@/utils'

import PracticeHeader from './modules/header.vue'
import PracticeQuestion from './modules/question.vue'

defineOptions({ name: 'ExamPortalPracticeDetail' })

/** 暂存的刷题会话；刷新页面后，随机练习、错题重练仍使用原来的试题 */
interface PracticeSession extends ExamPortalPracticeStartRespVO {
  mode: number // 刷题模式，参见 ExamPracticeModeEnum 枚举
  bankId?: number // 题库编号；为空表示全部错题
  results: Record<number, ExamPortalPracticeAnswerRespVO> // 试题编号与判分结果的映射
  removedQuestions: Record<number, ExamPortalPracticeQuestionRespVO> // 已移出错题本的试题；移出后服务端不再返回，留作回看
}

/** 开始方式：从入口新开、从第 1 题重新开始、恢复刷新前的会话 */
type PracticeStartType = 'new' | 'restart' | 'resume'

const route = useRoute()
const router = useRouter()
const message = useMessage() // 消息弹窗
const tagsViewStore = useTagsViewStore()
const userStore = useUserStore()

const bankId = computed(() => parseId(route.query.id) || undefined) // 题库编号；错题重练时，不传或 0 表示全部错题
const mode = computed(() =>
  route.query.mode ? Number(route.query.mode) : ExamPracticeModeEnum.ORDER
) // 刷题模式；不传时为顺序练习
const modeValid = computed(() =>
  (Object.values(ExamPracticeModeEnum) as number[]).includes(mode.value)
) // 刷题模式是否合法
const backPath = window.history.state?.back as null | string // 结束后返回的来源页：我的练习或我的题本

const containerRef = ref<HTMLElement>() // 专注模式的全屏容器
const { isFullscreen, toggle: toggleFullscreen } = useFullscreen(containerRef)

const loading = ref(true) // 是否加载中
const submitting = ref(false) // 是否提交中
const session = ref<PracticeSession>() // 刷题会话
const index = ref(0) // 当前位置
const question = ref<ExamPortalPracticeQuestionRespVO>() // 当前试题
const questionFailed = ref(false) // 当前试题是否加载失败
const userAnswer = ref<string[]>([]) // 当前作答
let startNo = 0 // 开始刷题的序号，只使用最后一次的会话

const total = computed(() => session.value?.questionIds.length ?? 0)
const questionId = computed(() => session.value?.questionIds[index.value])
const result = computed(() =>
  questionId.value ? session.value?.results[questionId.value] : undefined
)
const modeName = computed(() => {
  if (mode.value === ExamPracticeModeEnum.WRONG) {
    return '错题重练'
  }
  return mode.value === ExamPracticeModeEnum.RANDOM ? '随机练习' : '顺序练习'
})
const summary = computed(() => {
  const results = Object.values(session.value?.results ?? {})
  return {
    answered: results.length,
    right: results.filter((item) => item.result === ExamAnswerResultEnum.RIGHT).length
  }
})

/** 开始刷题 */
async function handleStart(type: PracticeStartType) {
  const currentNo = ++startNo
  const practice = { mode: mode.value, bankId: bankId.value }
  loading.value = true
  try {
    const cache = type === 'resume' ? readSession(practice.mode, practice.bankId) : undefined
    const data = cache ?? {
      ...(await startPractice({
        ...practice,
        restart: practice.mode === ExamPracticeModeEnum.ORDER && type === 'restart'
      })),
      ...practice,
      results: {},
      removedQuestions: {}
    }
    // 等待期间已切换题库或模式
    if (currentNo !== startNo) {
      return
    }
    session.value = data
    writeSession(data)
    index.value = cache ? getFirstUnansweredIndex() : data.startIndex
    await getQuestion()
  } finally {
    if (currentNo === startNo) {
      loading.value = false
    }
  }
}

/** 会话的暂存键，按租户、用户隔离 */
function getSessionKey(practiceMode: number, practiceBankId?: number) {
  return `exam:practice:${getTenantId()}:${userStore.getUser.id}:${practiceBankId ?? 0}:${practiceMode}`
}

/** 读取会话；顺序练习由服务器记录进度，不需要恢复 */
function readSession(practiceMode: number, practiceBankId?: number): PracticeSession | undefined {
  if (practiceMode === ExamPracticeModeEnum.ORDER) {
    return undefined
  }
  try {
    const cache = JSON.parse(
      sessionStorage.getItem(getSessionKey(practiceMode, practiceBankId)) ?? ''
    ) as PracticeSession
    return {
      ...cache,
      mode: practiceMode,
      bankId: practiceBankId
    }
  } catch {
    return undefined
  }
}

/** 暂存会话；按会话自身的题库与模式保存，不受切换路由影响 */
function writeSession(data: PracticeSession) {
  if (data.mode === ExamPracticeModeEnum.ORDER) {
    return
  }
  try {
    sessionStorage.setItem(getSessionKey(data.mode, data.bankId), JSON.stringify(data))
  } catch {
    // 存储不可用时，只影响刷新后的恢复
  }
}

/** 查询第一道未完成的位置；等待自评的简答题也未完成 */
function getFirstUnansweredIndex() {
  const ids = session.value?.questionIds ?? []
  const first = ids.findIndex(
    (id) =>
      (session.value?.results[id]?.result ?? ExamAnswerResultEnum.NONE) ===
      ExamAnswerResultEnum.NONE
  )
  return first < 0 ? Math.max(ids.length - 1, 0) : first
}

/** 查询当前试题 */
async function getQuestion() {
  const current = session.value
  if (!current || !questionId.value) {
    return
  }
  loading.value = true
  questionFailed.value = false
  question.value = undefined
  userAnswer.value = result.value?.userAnswer ?? []
  try {
    const data =
      current.removedQuestions[questionId.value] ??
      (await getPracticeQuestion(questionId.value, current.mode))
    // 等待期间可能已切换会话
    if (current === session.value) {
      question.value = data
    }
  } catch {
    if (current === session.value) {
      questionFailed.value = true
    }
  } finally {
    if (current === session.value) {
      loading.value = false
    }
  }
}

/** 切换试题 */
async function handleMove(offset: number) {
  const target = index.value + offset
  if (loading.value || submitting.value || target < 0 || target >= total.value) {
    return
  }
  index.value = target
  await getQuestion()
}

/** 保存判分结果到作答时的会话 */
function applyResult(current: PracticeSession, data: ExamPortalPracticeAnswerRespVO) {
  current.results[data.questionId] = data
  if (
    current.mode === ExamPracticeModeEnum.WRONG &&
    !data.wrong &&
    question.value?.id === data.questionId
  ) {
    current.removedQuestions[data.questionId] = question.value
  }
  writeSession(current)
}

/** 提交作答 */
async function handleSubmit() {
  const current = session.value
  if (!current || !questionId.value || submitting.value || result.value) {
    return
  }
  submitting.value = true
  try {
    const data = await answerPractice({
      groupUuid: current.groupUuid,
      mode: current.mode,
      questionId: questionId.value,
      userAnswer: userAnswer.value
    })
    applyResult(current, data)
  } finally {
    submitting.value = false
  }
}

/** 选择题、判断题：选中后立即判分 */
function handleChange() {
  const type = question.value?.type
  if (type === ExamQuestionTypeEnum.SINGLE || type === ExamQuestionTypeEnum.JUDGE) {
    void nextTick(handleSubmit)
  }
}

/** 简答题自评 */
async function handleSelfJudge(right: boolean) {
  const current = session.value
  if (!current || !questionId.value || submitting.value) {
    return
  }
  submitting.value = true
  try {
    const data = await selfJudgePractice({
      groupUuid: current.groupUuid,
      questionId: questionId.value,
      right
    })
    applyResult(current, data)
  } finally {
    submitting.value = false
  }
}

/** 收藏、取消收藏 */
async function handleFavorite() {
  const current = session.value
  const target = question.value
  if (!current || !target) {
    return
  }
  const targetId = target.id
  const favorite = !target.favorite
  await updateFavorite(targetId, favorite)
  // 等待期间可能已切题：更新原试题；切走又切回时，当前试题是重新加载的，也需要更新
  target.favorite = favorite
  if (question.value?.id === targetId) {
    question.value.favorite = favorite
  }
  writeSession(current)
  message.success(favorite ? '已收藏' : '已取消收藏')
}

/** 再练一次 */
async function handleRestart() {
  if (loading.value || submitting.value) {
    return
  }
  await handleStart('restart')
}

/** 结束刷题 */
async function handleClose() {
  sessionStorage.removeItem(getSessionKey(mode.value, bankId.value))
  if (document.fullscreenElement) {
    await document.exitFullscreen()
  }
  tagsViewStore.delView(router.currentRoute.value)
  if (backPath) {
    await router.push(backPath)
    return
  }
  await router.push(
    router.hasRoute('ExamPortalPractice')
      ? { name: 'ExamPortalPractice' }
      : { name: 'ExamPortalUserQuestion' }
  )
}

/** 按地址中的题库与模式，开始刷题 */
async function initPractice() {
  // 校验参数：刷题模式合法；只有错题重练可以不指定题库
  if (!modeValid.value) {
    message.warning('刷题模式不正确')
    await handleClose()
    return
  }
  if (!bankId.value && mode.value !== ExamPracticeModeEnum.WRONG) {
    message.warning('题库编号不正确')
    await handleClose()
    return
  }
  // 开始方式只使用一次；不修改地址，避免页面被重新创建
  const state = window.history.state ?? {}
  window.history.replaceState({ ...state, practiceStart: undefined }, '')
  await handleStart((state.practiceStart as PracticeStartType | undefined) ?? 'resume')
}

/** 地址中的题库或模式变化时，清空原会话并重新开始 */
watch([bankId, mode], async () => {
  if (route.name !== 'ExamPortalPracticeDetail') {
    return
  }
  startNo++
  session.value = undefined
  question.value = undefined
  questionFailed.value = false
  await initPractice()
})

/** 初始化 */
onMounted(initPractice)
</script>

<template>
  <div ref="containerRef" class="practice">
    <ContentWrap>
      <PracticeHeader
        :answered="summary.answered"
        :bank-name="session?.bankName"
        :fullscreen="isFullscreen"
        :index="index"
        :loaded="!!session"
        :mode-name="modeName"
        :right="summary.right"
        :total="total"
        @close="handleClose"
        @toggle-fullscreen="toggleFullscreen"
      />
    </ContentWrap>

    <ContentWrap>
      <div v-loading="loading" class="min-h-320px">
        <ElEmpty v-if="!loading && total === 0" description="没有可以练习的试题">
          <ElButton @click="handleClose">返回</ElButton>
        </ElEmpty>
        <ElResult v-else-if="questionFailed" icon="warning" title="试题加载失败">
          <template #extra><ElButton @click="getQuestion">重 试</ElButton></template>
        </ElResult>
        <PracticeQuestion
          v-else-if="question"
          v-model="userAnswer"
          :mode="mode"
          :question="question"
          :result="result"
          :submitting="submitting"
          @change="handleChange"
          @favorite="handleFavorite"
          @self-judge="handleSelfJudge"
          @submit="handleSubmit"
        />
      </div>
      <div v-if="total > 0" class="mt-20px flex justify-between">
        <ElButton :disabled="index === 0" @click="handleMove(-1)">上一题</ElButton>
        <ElButton v-if="index < total - 1" type="primary" @click="handleMove(1)">下一题</ElButton>
        <ElButton v-else :disabled="loading || submitting" type="primary" @click="handleRestart">
          再练一次
        </ElButton>
      </div>
    </ContentWrap>
  </div>
</template>

<style lang="scss" scoped>
// 专注模式下，全屏容器默认没有背景和滚动
.practice:fullscreen {
  padding: 24px max(24px, calc((100vw - 1000px) / 2));
  overflow: auto;
  background-color: var(--el-bg-color-page);
}
</style>
