<!-- 刷题 -->
<script lang="ts" setup>
// TODO @AI：感觉要拆分下？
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
import {
  DICT_TYPE,
  ExamAnswerResultEnum,
  ExamPracticeModeEnum,
  ExamQuestionTypeEnum
} from '@/utils/constants'
import { parseId } from '@/utils/id'
import { ExamAnswerForm, ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamPracticeDo' })

/** 暂存的刷题会话；刷新页面后，随机练习、错题重练仍使用原来的试题 */
interface PracticeSession extends ExamPortalPracticeStartRespVO {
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

const bankId = parseId(route.params.bankId) || undefined // 题库编号；为空表示全部错题
const mode = Number(route.query.mode) || ExamPracticeModeEnum.ORDER // 刷题模式
const sessionKey = `exam:practice:${getTenantId()}:${userStore.getUser.id}:${bankId ?? 0}:${mode}` // 会话的暂存键，按租户、用户隔离

const containerRef = ref<HTMLElement>() // 专注模式的全屏容器
const { isFullscreen, toggle: toggleFullscreen } = useFullscreen(containerRef)

const loading = ref(true) // 是否加载中
const submitting = ref(false) // 是否提交中
const session = ref<PracticeSession>() // 刷题会话
const index = ref(0) // 当前位置
const question = ref<ExamPortalPracticeQuestionRespVO>() // 当前试题
const questionFailed = ref(false) // 当前试题是否加载失败
const userAnswer = ref<string[]>([]) // 当前作答

const total = computed(() => session.value?.questionIds.length ?? 0)
const questionId = computed(() => session.value?.questionIds[index.value])
const result = computed(() =>
  questionId.value ? session.value?.results[questionId.value] : undefined
)
const isEssay = computed(() => question.value?.type === ExamQuestionTypeEnum.ESSAY)
const waitJudge = computed(() => result.value?.result === ExamAnswerResultEnum.NONE)
const modeName = computed(() => {
  if (mode === ExamPracticeModeEnum.WRONG) {
    return '错题重练'
  }
  return mode === ExamPracticeModeEnum.RANDOM ? '随机练习' : '顺序练习'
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
  loading.value = true
  try {
    const cache = type === 'resume' ? readSession() : undefined
    session.value = cache ?? {
      ...(await startPractice({
        mode,
        bankId,
        restart: mode === ExamPracticeModeEnum.ORDER && type === 'restart'
      })),
      results: {},
      removedQuestions: {}
    }
    writeSession()
    index.value = cache ? getFirstUnansweredIndex() : session.value.startIndex
    await getQuestion()
  } finally {
    loading.value = false
  }
}

/** 读取会话；顺序练习由服务器记录进度，不需要恢复 */
function readSession(): PracticeSession | undefined {
  if (mode === ExamPracticeModeEnum.ORDER) {
    return undefined
  }
  try {
    return JSON.parse(sessionStorage.getItem(sessionKey) ?? '') as PracticeSession
  } catch {
    return undefined
  }
}

/** 暂存会话 */
function writeSession() {
  if (mode === ExamPracticeModeEnum.ORDER) {
    return
  }
  try {
    sessionStorage.setItem(sessionKey, JSON.stringify(session.value))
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
  if (!questionId.value) {
    return
  }
  loading.value = true
  questionFailed.value = false
  question.value = undefined
  userAnswer.value = result.value?.userAnswer ?? []
  try {
    question.value =
      session.value?.removedQuestions[questionId.value] ??
      (await getPracticeQuestion(questionId.value, mode))
  } catch {
    questionFailed.value = true
  } finally {
    loading.value = false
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

/** 保存判分结果 */
function applyResult(data: ExamPortalPracticeAnswerRespVO) {
  if (session.value) {
    session.value.results[data.questionId] = data
    if (mode === ExamPracticeModeEnum.WRONG && !data.wrong && question.value) {
      session.value.removedQuestions[data.questionId] = question.value
    }
    writeSession()
  }
}

/** 提交作答 */
async function handleSubmit() {
  if (!session.value || !questionId.value || submitting.value || result.value) {
    return
  }
  submitting.value = true
  try {
    applyResult(
      await answerPractice({
        groupUuid: session.value.groupUuid,
        mode,
        questionId: questionId.value,
        userAnswer: userAnswer.value
      })
    )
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
  if (!session.value || !questionId.value || submitting.value) {
    return
  }
  submitting.value = true
  try {
    applyResult(
      await selfJudgePractice({
        groupUuid: session.value.groupUuid,
        questionId: questionId.value,
        right
      })
    )
  } finally {
    submitting.value = false
  }
}

/** 收藏、取消收藏 */
async function handleFavorite() {
  if (!question.value) {
    return
  }
  const favorite = !question.value.favorite
  await updateFavorite(question.value.id, favorite)
  question.value.favorite = favorite
  writeSession()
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
  sessionStorage.removeItem(sessionKey)
  if (document.fullscreenElement) {
    await document.exitFullscreen()
  }
  tagsViewStore.delView(router.currentRoute.value)
  await router.push('/exam/portal/practice')
}

/** 初始化 */
onMounted(async () => {
  // 开始方式只使用一次；不修改地址，避免页面被重新创建
  const state = window.history.state ?? {}
  window.history.replaceState({ ...state, practiceStart: undefined }, '')
  await handleStart((state.practiceStart as PracticeStartType | undefined) ?? 'resume')
})
</script>

<template>
  <div ref="containerRef" class="practice">
    <ContentWrap>
      <div class="flex flex-wrap items-center gap-12px">
        <span v-if="session" class="text-16px font-bold">
          {{ session.bankName || '全部错题' }}
        </span>
        <ElTag>{{ modeName }}</ElTag>
        <span class="text-[var(--el-text-color-secondary)]">
          本次已答 {{ summary.answered }} 题，答对 {{ summary.right }} 题
        </span>
        <div class="ml-auto">
          <ElButton @click="toggleFullscreen">
            {{ isFullscreen ? '退出专注' : '专注模式' }}
          </ElButton>
          <ElButton @click="handleClose">结束刷题</ElButton>
        </div>
      </div>
      <ElProgress
        v-if="total > 0"
        :percentage="Math.round(((index + 1) / total) * 100)"
        class="mt-12px"
      >
        {{ index + 1 }} / {{ total }}
      </ElProgress>
    </ContentWrap>

    <ContentWrap>
      <div v-loading="loading" class="practice__main">
        <ElEmpty v-if="!loading && total === 0" description="没有可以练习的试题">
          <ElButton @click="handleClose">返回</ElButton>
        </ElEmpty>
        <ElResult v-else-if="questionFailed" icon="warning" title="试题加载失败">
          <template #extra><ElButton @click="getQuestion">重 试</ElButton></template>
        </ElResult>
        <template v-else-if="question">
          <div class="mb-16px flex flex-wrap items-center gap-10px">
            <DictTag :type="DICT_TYPE.EXAM_QUESTION_TYPE" :value="question.type" />
            <DictTag :type="DICT_TYPE.EXAM_QUESTION_DIFFICULTY" :value="question.difficulty" />
            <div class="ml-auto">
              <ElButton link type="primary" @click="handleFavorite">
                <Icon :icon="question.favorite ? 'ep:star-filled' : 'ep:star'" class="mr-4px" />
                {{ question.favorite ? '取消收藏' : '收藏' }}
              </ElButton>
            </div>
          </div>

          <!-- 已判分：展示答案与解析 -->
          <template v-if="result">
            <ExamQuestionView
              :analysis="result.analysis"
              :standard-answer="result.standardAnswer"
              :options="question.options"
              :show-type="false"
              :stem="question.stem"
              :type="question.type"
              :user-answer="result.userAnswer"
            />
            <div
              v-if="!result.standardAnswer"
              class="mt-10px text-[var(--el-text-color-secondary)]"
            >
              答案与解析将在考试公布答案后可见
            </div>
            <div class="mt-16px flex flex-wrap items-center gap-12px">
              <template v-if="waitJudge">
                <span>对照参考答案，这道题你答对了吗？</span>
                <ElButton :loading="submitting" type="success" @click="handleSelfJudge(true)">
                  答对了
                </ElButton>
                <ElButton
                  :loading="submitting"
                  class="!ml-0"
                  type="danger"
                  @click="handleSelfJudge(false)"
                >
                  答错了
                </ElButton>
              </template>
              <template v-else>
                <DictTag :type="DICT_TYPE.EXAM_ANSWER_RESULT" :value="result.result" />
                <span v-if="result.wrong" class="text-[var(--el-text-color-secondary)]">
                  <template v-if="mode === ExamPracticeModeEnum.WRONG">
                    连续答对 {{ result.rightStreak }} / 3 次，满 3 次自动移出错题本
                  </template>
                  <template v-else-if="result.result === ExamAnswerResultEnum.RIGHT">
                    该题仍在错题本中，可在错题重练中移出
                  </template>
                  <template v-else>已加入错题本</template>
                </span>
                <span
                  v-else-if="mode === ExamPracticeModeEnum.WRONG"
                  class="text-[var(--el-color-success)]"
                >
                  已掌握，移出错题本
                </span>
              </template>
            </div>
          </template>
          <!-- 未作答 -->
          <template v-else>
            <div v-dompurify-html="question.stem" class="practice__stem"></div>
            <ExamAnswerForm
              v-model="userAnswer"
              :blank-count="question.blankCount"
              :disabled="submitting"
              :options="question.options"
              :type="question.type"
              @change="handleChange"
            />
            <ElButton
              :disabled="userAnswer.length === 0 && !isEssay"
              :loading="submitting"
              class="mt-16px"
              type="primary"
              @click="handleSubmit"
            >
              {{ isEssay ? '查看参考答案' : '提交答案' }}
            </ElButton>
          </template>
        </template>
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
.practice {
  // 专注模式下，全屏容器默认没有背景和滚动
  &:fullscreen {
    padding: 24px max(24px, calc((100vw - 1000px) / 2));
    overflow: auto;
    background-color: var(--el-bg-color-page);
  }

  &__main {
    min-height: 320px;
  }

  &__stem {
    margin-bottom: 16px;
    font-size: 16px;
    line-height: 1.8;
    overflow-wrap: anywhere;

    :deep(p) {
      margin: 0;
    }

    :deep(img) {
      max-width: 100%;
    }
  }
}
</style>
