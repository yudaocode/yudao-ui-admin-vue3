<!-- AI 生成题目：描述需求后流式生成，可随时停止、预览微调、继续追问调整；只返回题目，由父组件确认后写入 -->
<script lang="ts" setup>
import type { ScrollbarInstance } from 'element-plus'

import type {
  SurveyAiGenerateQuestion,
  SurveyAiGenerateReqVO,
  SurveyAiGenerateStreamRespVO
} from '@/api/survey/survey'
import type { SurveyQuestion } from '@/api/survey/types'

import { aiGenerateSurveyStream } from '@/api/survey/survey'
import { toPlainText } from '@/utils'
import { DICT_TYPE, SurveyQuestionTypeEnum } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'

import QuestionPreview from './question-preview.vue'

defineOptions({ name: 'SurveyAiGenerate' })

const props = defineProps<{
  surveyId?: number // 问卷编号，新建问卷时为空
}>()
const questions = defineModel<SurveyQuestion[]>({ required: true })
const loading = defineModel<boolean>('loading', { default: false })

const PROMPT_MIN = 10
const PROMPT_MAX = 500
const QUESTION_MAX = 30 // 单次生成的题目上限
const EXAMPLES = [
  {
    name: '员工培训满意度调查',
    scene: 'education',
    prompt: '面向参加培训的员工做满意度调查，包含课程内容、讲师表现、组织安排和改进建议'
  },
  {
    name: '活动报名登记表',
    scene: 'event',
    prompt: '用于线下活动报名登记，收集姓名、手机号、所在单位、参加场次、用餐需求和备注'
  },
  {
    name: '客户服务 NPS 调研',
    scene: 'satisfaction',
    prompt: '调研客户服务的净推荐值，包含推荐意愿、响应速度、问题解决情况、服务态度和打分原因'
  },
  {
    name: '内部投票选举',
    scene: 'hr',
    prompt: '用于公司内部优秀员工投票选举，包含投票人部门、候选人选择、推荐理由和补充意见'
  },
  {
    name: '产品体验反馈收集',
    scene: 'market',
    prompt: '收集用户对产品的体验反馈，包含使用频率、常用功能、易用性评分、遇到的问题和期望功能'
  }
] // 快捷示例，scene 为使用场景的字典值
const REFINE_EXAMPLES = ['增加 2 道满意度评分题', '把开放题改为单选题', '精简到 8 道题'] // 快捷调整建议

const message = useMessage()

const formData = ref<SurveyAiGenerateReqVO>({ prompt: '' })
const refinePrompt = ref('') // 调整要求
const rounds = ref<string[]>([]) // 已完成的每轮需求，第一项为首次生成
const output = ref('') // 模型已返回的正文
const reasoning = ref('') // 模型已返回的思考过程
const reasoningActive = ref<string[]>([]) // 思考过程是否展开
const outputRef = ref<ScrollbarInstance>()
const reasoningRef = ref<ScrollbarInstance>()
let controller: AbortController | undefined // 进行中的生成请求

const sceneOptions = computed(() => getStringDictOptions(DICT_TYPE.SURVEY_TEMPLATE_CATEGORY))
const promptValid = computed(() => formData.value.prompt.trim().length >= PROMPT_MIN)
const progressText = computed(() => {
  const count = output.value.match(/"title"\s*:/g)?.length ?? 0
  if (count > 0) {
    return `正在生成第 ${count} 题`
  }
  return reasoning.value ? '正在思考' : '正在生成，请稍候'
})

/** 填入快捷示例，并选中对应的使用场景 */
function handleExample({ prompt, scene }: (typeof EXAMPLES)[number]) {
  formData.value.prompt = prompt
  formData.value.scene = sceneOptions.value.find((dict) => dict.value === scene)?.label
}

/** 首次生成或重新生成，覆盖已有题目与调整记录 */
async function handleGenerate() {
  const prompt = formData.value.prompt.trim()
  if (await generate({ ...formData.value, prompt })) {
    rounds.value = [prompt]
  }
}

/** 在当前题目的基础上，按要求调整 */
async function handleRefine() {
  const prompt = refinePrompt.value.trim()
  if (!prompt || loading.value) {
    return
  }
  if (await generate({ prompt, currentQuestions: questions.value.map(buildCurrentQuestion) })) {
    rounds.value.push(prompt)
    refinePrompt.value = ''
  }
}

/** 回车调整；输入法选词时不处理 */
function handleRefineEnter(event: Event | KeyboardEvent) {
  const { isComposing, keyCode } = event as KeyboardEvent
  if (!isComposing && keyCode !== 229) {
    handleRefine()
  }
}

/** 发起一轮流式生成，返回是否成功；失败或停止时，保留已输入的内容与已有题目 */
async function generate(data: SurveyAiGenerateReqVO): Promise<boolean> {
  stop()
  controller = new AbortController()
  const { signal } = controller
  loading.value = true
  reasoningActive.value = ['reasoning']
  try {
    await aiGenerateSurveyStream({ ...data, id: props.surveyId }, signal, handleMessage)
  } catch (error) {
    if (!signal.aborted) {
      clearOutput()
      message.error(error instanceof Error ? error.message : 'AI 生成失败，请稍后重试')
    }
    return false
  } finally {
    if (!signal.aborted) {
      loading.value = false
    }
  }
  return !signal.aborted
}

/** 处理返回的一段内容；结束时更新题目，并收起思考过程 */
function handleMessage(data: SurveyAiGenerateStreamRespVO) {
  if (data.finished) {
    questions.value = data.questions ?? []
    reasoningActive.value = []
    return
  }
  output.value += data.delta ?? ''
  reasoning.value += data.reasoning ?? ''
}

/** 精简题目，作为调整时的上下文；不携带 Key 与富文本 */
function buildCurrentQuestion(question: SurveyQuestion): SurveyAiGenerateQuestion {
  const { type, title, description, required, options, rows, cols, props: questionProps } = question
  return {
    type,
    title: toPlainText(
      type === SurveyQuestionTypeEnum.DESCRIPTION ? questionProps?.content : title
    ),
    description: toPlainText(description) || undefined,
    required,
    options: (options ?? cols)?.map((option) => toPlainText(option.label)),
    rows: rows?.map((row) => toPlainText(row.label)),
    min: questionProps?.min,
    max: questionProps?.max
  }
}

/** 清空模型返回的内容 */
function clearOutput() {
  output.value = ''
  reasoning.value = ''
}

/** 停止进行中的生成，忽略其结果 */
function stop() {
  controller?.abort()
  loading.value = false
  clearOutput()
}

/** 停止生成，并清空调整记录 */
function cancel() {
  stop()
  rounds.value = []
  refinePrompt.value = ''
}

/** 内容增加时，滚动到底部 */
watch(
  [output, reasoning],
  () => {
    for (const scrollbar of [outputRef.value, reasoningRef.value]) {
      scrollbar?.setScrollTop(scrollbar.wrapRef?.scrollHeight ?? 0)
    }
  },
  { flush: 'post' }
)

/** 卸载 */
onBeforeUnmount(cancel)

/** 供父组件在关闭弹窗时取消生成 */
defineExpose({ cancel })
</script>

<template>
  <div class="w-full">
    <!-- 需求描述 -->
    <ElInput
      v-model="formData.prompt"
      type="textarea"
      :rows="4"
      :maxlength="PROMPT_MAX"
      :disabled="loading"
      show-word-limit
      placeholder="例如：面向新入职员工的培训满意度调查，包含讲师、内容和改进建议"
    />
    <div
      v-if="questions.length === 0 && !loading"
      class="mt-8px flex flex-wrap items-center gap-6px"
    >
      <span class="text-12px text-[var(--el-text-color-secondary)]">试试：</span>
      <ElButton
        v-for="example in EXAMPLES"
        :key="example.name"
        size="small"
        round
        class="!ml-0"
        @click="handleExample(example)"
      >
        {{ example.name }}
      </ElButton>
    </div>
    <div class="mt-8px flex items-center gap-8px">
      <ElSelect
        v-model="formData.scene"
        clearable
        :disabled="loading"
        placeholder="使用场景（选填）"
        aria-label="使用场景"
        class="!w-160px"
      >
        <ElOption
          v-for="dict in sceneOptions"
          :key="dict.value"
          :label="dict.label"
          :value="dict.label"
        />
      </ElSelect>
      <ElInputNumber
        v-model="formData.questionCount"
        :min="1"
        :max="QUESTION_MAX"
        :precision="0"
        :disabled="loading"
        controls-position="right"
        placeholder="题数（选填）"
        aria-label="题数"
        class="!w-150px"
      />
      <ElButton v-if="loading" class="ml-auto" @click="stop">停止生成</ElButton>
      <ElButton
        v-else
        type="primary"
        plain
        class="ml-auto"
        :disabled="!promptValid"
        :title="promptValid ? '' : `请用 ${PROMPT_MIN} 到 ${PROMPT_MAX} 个字符描述需求`"
        @click="handleGenerate"
      >
        {{ questions.length > 0 ? '重新生成' : '生成题目' }}
      </ElButton>
    </div>

    <!-- 生成过程 -->
    <ElCollapse v-if="reasoning" v-model="reasoningActive" class="mt-12px">
      <ElCollapseItem title="思考过程" name="reasoning">
        <ElScrollbar ref="reasoningRef" max-height="160px">
          <div
            class="whitespace-pre-wrap break-words text-12px leading-20px text-[var(--el-text-color-secondary)]"
          >
            {{ reasoning }}
          </div>
        </ElScrollbar>
      </ElCollapseItem>
    </ElCollapse>
    <template v-if="loading">
      <div class="mb-6px mt-12px text-13px font-600" aria-live="polite">{{ progressText }}</div>
      <ElScrollbar v-if="output" ref="outputRef" max-height="240px">
        <div
          class="whitespace-pre-wrap break-all rounded-4px bg-[var(--el-fill-color-light)] px-10px py-8px text-12px leading-20px"
        >
          {{ output }}
        </div>
      </ElScrollbar>
    </template>

    <!-- 题目预览与调整 -->
    <template v-else-if="questions.length > 0">
      <div class="mb-6px mt-12px text-13px font-600">
        题目预览（{{ questions.length }}），可修改标题或移除题目
      </div>
      <ElScrollbar max-height="320px">
        <QuestionPreview v-model="questions" editable />
      </ElScrollbar>
      <div class="mb-6px mt-12px text-13px font-600">继续调整</div>
      <ElScrollbar max-height="80px">
        <div
          v-for="(round, index) in rounds"
          :key="index"
          class="truncate text-12px leading-20px text-[var(--el-text-color-secondary)]"
          :title="round"
        >
          第 {{ index + 1 }} 轮：{{ round }}
        </div>
      </ElScrollbar>
      <div class="mt-6px flex items-center gap-8px">
        <ElInput
          v-model="refinePrompt"
          :maxlength="PROMPT_MAX"
          placeholder="例如：增加 2 道满意度评分题"
          aria-label="调整要求"
          class="min-w-0 flex-1"
          @keydown.enter.prevent="handleRefineEnter"
        />
        <ElButton type="primary" plain :disabled="!refinePrompt.trim()" @click="handleRefine">
          调整题目
        </ElButton>
      </div>
      <div class="mt-6px flex flex-wrap gap-6px">
        <ElButton
          v-for="example in REFINE_EXAMPLES"
          :key="example"
          size="small"
          round
          class="!ml-0"
          @click="refinePrompt = example"
        >
          {{ example }}
        </ElButton>
      </div>
    </template>
  </div>
</template>
