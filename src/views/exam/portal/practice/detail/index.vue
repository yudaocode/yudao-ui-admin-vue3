<!-- 刷题：路由 /exam/portal/practice-detail?id=&mode=；id 为题库编号，仅错题重练、收藏专项允许不传或传 0（表示全部错题、全部收藏的试题）；结束后按 history.state.back 返回来源页 -->
<script lang="ts" setup>
import type {
  ExamPortalPracticeAnswerRespVO,
  ExamPortalPracticeQuestionRespVO,
  ExamPortalPracticeStartRespVO
} from '@/api/exam/portal/practice'

import { useFullscreen, useMediaQuery } from '@vueuse/core'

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
import {
  ExamAnswerResultEnum,
  ExamPracticeModeEnum,
  ExamPracticeModeOptions,
  ExamQuestionTypeEnum
} from '@/utils/constants'
import { parseId } from '@/utils'
import { ExamPortalPracticeDocumentModal } from '@/views/exam/portal/practice/components'

import PracticeCard from './modules/card.vue'
import PracticeHeader from './modules/header.vue'
import PracticeQuestion from './modules/question.vue'

defineOptions({ name: 'ExamPortalPracticeDetail' })

/** 暂存的刷题会话；刷新页面后，除顺序练习外，仍使用原来的试题 */
interface PracticeSession extends ExamPortalPracticeStartRespVO {
  mode: number // 刷题模式，参见 ExamPracticeModeEnum 枚举
  bankId?: number // 题库编号；为空表示全部错题、全部收藏的试题
  results: Record<number, ExamPortalPracticeAnswerRespVO> // 试题编号与判分结果的映射
  removedQuestions: Record<number, ExamPortalPracticeQuestionRespVO> // 已移出错题本、已取消收藏的试题；服务端不再返回，留作回看
  viewedIds: number[] // 背题模式已浏览的试题编号列表
}

/** 开始方式：从入口新开、从第 1 题重新开始、恢复刷新前的会话 */
type PracticeStartType = 'new' | 'restart' | 'resume'

const route = useRoute()
const router = useRouter()
const message = useMessage() // 消息弹窗
const tagsViewStore = useTagsViewStore()
const userStore = useUserStore()

const bankId = computed(() => parseId(route.query.id) || undefined) // 题库编号；错题重练、收藏专项时，不传或 0 表示全部
const mode = computed(() =>
  route.query.mode ? Number(route.query.mode) : ExamPracticeModeEnum.ORDER
) // 刷题模式；不传时为顺序练习
const modeValid = computed(() =>
  (Object.values(ExamPracticeModeEnum) as number[]).includes(mode.value)
) // 刷题模式是否合法
const backPath = window.history.state?.back as null | string // 结束后返回的来源页：我的练习、我的题本或我的收藏

const containerRef = ref<HTMLElement>() // 专注模式的全屏容器
const { isFullscreen, toggle: toggleFullscreen } = useFullscreen(containerRef)
const wideScreen = useMediaQuery('(min-width: 1100px)') // 宽屏在左侧展示答题卡，窄屏使用弹窗
const cardExpanded = ref(true) // 宽屏的答题卡是否展开
const cardVisible = ref(false) // 窄屏的答题卡弹窗是否展示
const documentModalRef = ref<InstanceType<typeof ExamPortalPracticeDocumentModal>>()

const loading = ref(true) // 是否加载中
const submitting = ref(false) // 是否提交中
const session = ref<PracticeSession>() // 刷题会话
const index = ref(0) // 当前位置
const question = ref<ExamPortalPracticeQuestionRespVO>() // 当前试题
const questionFailed = ref(false) // 当前试题是否加载失败
const userAnswer = ref<string[]>([]) // 当前作答
const answerVisible = ref(true) // 背题模式是否显示答案；切换试题后保持
let startNo = 0 // 开始刷题的序号，只使用最后一次的会话

const total = computed(() => session.value?.questionIds.length ?? 0)
const questionId = computed(() => session.value?.questionIds[index.value])
const result = computed(() =>
  questionId.value ? session.value?.results[questionId.value] : undefined
)
const isRecite = computed(() => mode.value === ExamPracticeModeEnum.RECITE)
const bankOptional = computed(
  () => mode.value === ExamPracticeModeEnum.WRONG || mode.value === ExamPracticeModeEnum.FAVORITE
) // 是否可以不指定题库
const modeName = computed(
  () => ExamPracticeModeOptions.find((item) => item.value === mode.value)?.label ?? ''
)
const title = computed(() => {
  if (!session.value) {
    return undefined
  }
  const allName = mode.value === ExamPracticeModeEnum.FAVORITE ? '全部收藏' : '全部错题'
  return session.value.bankName || allName
})
const summary = computed(() => {
  if (isRecite.value) {
    return `已浏览 ${session.value?.viewedIds.length ?? 0} / ${total.value} 题`
  }
  const results = Object.values(session.value?.results ?? {})
  const rightCount = results.filter((item) => item.result === ExamAnswerResultEnum.RIGHT).length
  return `已答 ${results.length} / ${total.value} 题，答对 ${rightCount} 题`
}) // 本次统计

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
      removedQuestions: {},
      viewedIds: []
    }
    // 等待期间已切换题库或模式
    if (currentNo !== startNo) {
      return
    }
    session.value = data
    writeSession(data)
    // 背题模式没有作答，恢复到最近浏览的位置
    index.value =
      cache && practice.mode !== ExamPracticeModeEnum.RECITE
        ? getFirstUnansweredIndex()
        : data.startIndex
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
      markViewed(current)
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

/** 背题模式：标记当前试题已浏览，并记录位置，用于刷新后恢复 */
function markViewed(current: PracticeSession) {
  if (current.mode !== ExamPracticeModeEnum.RECITE || !questionId.value) {
    return
  }
  if (!current.viewedIds.includes(questionId.value)) {
    current.viewedIds.push(questionId.value)
  }
  current.startIndex = index.value
  writeSession(current)
}

/** 切换到指定位置的试题 */
async function handleSelect(target: number) {
  cardVisible.value = false
  if (
    loading.value ||
    submitting.value ||
    target === index.value ||
    target < 0 ||
    target >= total.value
  ) {
    return
  }
  index.value = target
  await getQuestion()
}

/** 答题卡按钮操作：宽屏展开、收起，窄屏打开弹窗 */
function handleToggleCard() {
  if (wideScreen.value) {
    cardExpanded.value = !cardExpanded.value
  } else {
    cardVisible.value = true
  }
}

/** 查看当前题库的参考资料 */
function handleDocument() {
  if (bankId.value) {
    void documentModalRef.value?.open(bankId.value)
  }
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
  // 收藏专项：取消收藏后服务端不再返回，留作回看
  if (current.mode === ExamPracticeModeEnum.FAVORITE) {
    if (favorite) {
      delete current.removedQuestions[targetId]
    } else {
      current.removedQuestions[targetId] = target
    }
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
  // 直接打开地址时没有来源页，返回有权限的菜单
  const name = ['ExamPortalPractice', 'ExamPortalUserQuestion', 'ExamPortalFavorite'].find((item) =>
    router.hasRoute(item)
  )
  await router.push(name ? { name } : { path: '/' })
}

/** 按地址中的题库与模式，开始刷题 */
async function initPractice() {
  // 校验参数：刷题模式合法；只有错题重练、收藏专项可以不指定题库
  if (!modeValid.value) {
    message.warning('刷题模式不正确')
    await handleClose()
    return
  }
  if (!bankId.value && !bankOptional.value) {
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
        :document-visible="!!bankId"
        :fullscreen="isFullscreen"
        :index="index"
        :mode-name="modeName"
        :summary="summary"
        :title="title"
        :total="total"
        @close="handleClose"
        @document="handleDocument"
        @toggle-card="handleToggleCard"
        @toggle-fullscreen="toggleFullscreen"
      />
    </ContentWrap>

    <div class="flex items-start gap-16px">
      <!-- 宽屏的答题卡 -->
      <ContentWrap v-if="session && wideScreen && cardExpanded" class="w-292px flex-none">
        <ElScrollbar max-height="65vh">
          <PracticeCard
            :index="index"
            :question-ids="session.questionIds"
            :recite="isRecite"
            :results="session.results"
            :summary="summary"
            :viewed-ids="session.viewedIds"
            class="p-4px"
            @select="handleSelect"
          />
        </ElScrollbar>
      </ContentWrap>
      <ContentWrap class="min-w-0 flex-1">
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
            v-model:answer-visible="answerVisible"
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
          <ElButton :disabled="index === 0" @click="handleSelect(index - 1)">上一题</ElButton>
          <ElButton v-if="index < total - 1" type="primary" @click="handleSelect(index + 1)">
            下一题
          </ElButton>
          <ElButton v-else :disabled="loading || submitting" type="primary" @click="handleRestart">
            {{ isRecite ? '重新背题' : '再练一次' }}
          </ElButton>
        </div>
      </ContentWrap>
    </div>

    <!-- 窄屏的答题卡 -->
    <Dialog v-model="cardVisible" :fullscreen="false" title="答题卡" width="90%">
      <ElScrollbar max-height="65vh">
        <PracticeCard
          v-if="session"
          :index="index"
          :question-ids="session.questionIds"
          :recite="isRecite"
          :results="session.results"
          :summary="summary"
          :viewed-ids="session.viewedIds"
          class="p-4px"
          @select="handleSelect"
        />
      </ElScrollbar>
    </Dialog>
    <!-- 参考资料弹窗；放在全屏容器内，专注模式下也能展示 -->
    <ExamPortalPracticeDocumentModal ref="documentModalRef" />
  </div>
</template>

<style lang="scss" scoped>
// 专注模式下，全屏容器默认没有背景和滚动
.practice:fullscreen {
  padding: 24px max(24px, calc((100vw - 1200px) / 2));
  overflow: auto;
  background-color: var(--el-bg-color-page);
}
</style>
