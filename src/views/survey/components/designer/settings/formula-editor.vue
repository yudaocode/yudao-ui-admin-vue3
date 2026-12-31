<!-- 公式编辑：AI 生成、插入引用与函数、实时校验、试算 -->
<script lang="ts" setup>
import type { InputInstance } from 'element-plus'

import type { SurveyQuestion } from '@/api/survey/types'

import { aiGenerateFormula } from '@/api/survey/survey'
import { SURVEY_FORMULA_FUNCTIONS } from '@/views/survey/components/schema'

import { useDesigner } from '../composables/use-designer'
import {
  getFormulaError,
  getFormulaOptions,
  getFormulaTokens,
  patchObject,
  translateFormula,
  tryFormula
} from '../utils'

defineOptions({ name: 'SurveyDesignerFormulaEditor' })

const props = defineProps<{
  question: SurveyQuestion // 公式题
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion, input?: boolean] }>()

const OPERATORS = ['+', '-', '*', '/', '(', ')', ',']

const { labels, questionMap, questions, schema, surveyId } = useDesigner()

const dialogVisible = ref(false)
const expression = ref('') // 编辑中的公式
const keyword = ref('') // 引用搜索
const samples = ref<Record<string, string>>({}) // 引用 → 试算输入
const inputRef = ref<InputInstance>()
const aiPrompt = ref('') // AI 生成公式的需求
const aiLoading = ref(false)
let controller: AbortController | undefined // 进行中的 AI 生成请求

const savedExpression = computed<string>(() => props.question.props?.expression ?? '')
const precedingQuestions = computed(() => {
  const index = questions.value.findIndex((question) => question.key === props.question.key)
  return questions.value.slice(0, Math.max(0, index))
})
const savedError = computed(() => getFormulaError(savedExpression.value, precedingQuestions.value))
const references = computed(() =>
  precedingQuestions.value.flatMap((question) =>
    getFormulaOptions(question, labels.value.get(question.key) ?? '')
  )
)
const referenceLabels = computed(
  () => new Map(references.value.map((reference) => [reference.token, reference.label]))
)
const filteredReferences = computed(() =>
  references.value.filter((reference) => reference.label.includes(keyword.value.trim()))
)
const error = computed(() => getFormulaError(expression.value, precedingQuestions.value))
const tokens = computed(() => (error.value ? [] : getFormulaTokens(expression.value)))
const result = computed(() =>
  error.value
    ? null
    : tryFormula(expression.value, props.question.props?.precision, schema.value, samples.value)
)

/** 打开弹窗 */
function handleOpen() {
  expression.value = savedExpression.value
  keyword.value = ''
  samples.value = {}
  aiPrompt.value = ''
  dialogVisible.value = true
}

/**
 * 在光标处插入内容
 *
 * @param offset 光标相对插入内容末尾的偏移，插入函数时停在括号内
 */
async function handleInsert(content: string, offset = 0) {
  const element = inputRef.value?.textarea
  const start = element?.selectionStart ?? expression.value.length
  const end = element?.selectionEnd ?? start
  expression.value = expression.value.slice(0, start) + content + expression.value.slice(end)
  await nextTick()
  const position = start + content.length + offset
  element?.focus()
  element?.setSelectionRange(position, position)
}

/** AI 生成公式，覆盖编辑中的公式；失败时保留原公式 */
async function handleAiGenerate() {
  const prompt = aiPrompt.value.trim()
  if (!prompt || references.value.length === 0 || aiLoading.value) {
    return
  }
  controller = new AbortController()
  const { signal } = controller
  aiLoading.value = true
  try {
    const data = await aiGenerateFormula({ surveyId, prompt, references: references.value }, signal)
    if (!signal.aborted) {
      expression.value = data.expression
    }
  } catch (error) {
    if (!signal.aborted) {
      throw error
    }
  } finally {
    if (!signal.aborted) {
      aiLoading.value = false
    }
  }
}

/** 回车生成；输入法选词时不处理 */
function handleAiEnter(event: Event | KeyboardEvent) {
  const { isComposing, keyCode } = event as KeyboardEvent
  if (!isComposing && keyCode !== 229) {
    handleAiGenerate()
  }
}

/** 取消进行中的 AI 生成，忽略其结果 */
function cancelAiGenerate() {
  controller?.abort()
  aiLoading.value = false
}

/** 确定 */
function handleConfirm() {
  const data = patchObject(props.question.props ?? {}, { expression: expression.value.trim() })
  dialogVisible.value = false
  emit('change', patchObject(props.question, { props: data }))
}

/** 卸载 */
onBeforeUnmount(cancelAiGenerate)
</script>

<template>
  <div class="w-full">
    <div
      class="border rounded-4px border-solid bg-[var(--el-fill-color-light)] px-10px py-6px text-13px leading-20px [overflow-wrap:anywhere]"
      :class="
        savedExpression && savedError
          ? 'border-[var(--el-color-danger-light-5)]'
          : 'border-transparent'
      "
    >
      {{
        savedExpression ? translateFormula(savedExpression, questionMap, labels) : '还没有设置公式'
      }}
    </div>
    <div v-if="savedExpression && savedError" class="text-12px text-[var(--el-color-danger)]">
      {{ savedError }}
    </div>
    <ElButton class="mt-6px" @click="handleOpen">编辑公式</ElButton>

    <Dialog v-model="dialogVisible" title="编辑公式" width="860" @close="cancelAiGenerate">
      <!-- AI 生成公式 -->
      <div class="mb-12px flex items-center gap-8px">
        <ElInput
          v-model="aiPrompt"
          :disabled="references.length === 0 || aiLoading"
          :maxlength="500"
          :placeholder="
            references.length > 0
              ? '描述计算需求，例如：单价乘以数量再加运费'
              : '前面没有可以计算的题目，暂时不能使用 AI 生成'
          "
          aria-label="AI 生成公式的需求"
          class="min-w-0 flex-1"
          @keydown.enter.prevent="handleAiEnter"
        />
        <ElButton
          type="primary"
          plain
          :disabled="references.length === 0 || !aiPrompt.trim()"
          :loading="aiLoading"
          @click="handleAiGenerate"
        >
          AI 生成
        </ElButton>
      </div>
      <!-- 两列不拉伸：ElScrollbar 默认高 100%，在拉伸列中会溢出并盖住底部按钮 -->
      <div class="flex items-start gap-16px">
        <!-- 可引用的题目 -->
        <div class="w-280px flex-none">
          <ElInput v-model="keyword" clearable placeholder="搜索题目" class="mb-8px" />
          <ElScrollbar height="360px">
            <button
              v-for="reference in filteredReferences"
              :key="reference.token"
              type="button"
              class="w-full flex cursor-pointer gap-6px border-0 rounded-4px bg-transparent px-8px py-5px text-left text-13px text-[var(--el-text-color-regular)] focus-visible:bg-[var(--el-fill-color-light)] hover:bg-[var(--el-fill-color-light)] focus-visible:text-[var(--el-color-primary)] hover:text-[var(--el-color-primary)]"
              :title="reference.label"
              @click="handleInsert(reference.token)"
            >
              <span class="min-w-0 flex-1 truncate">{{ reference.label }}</span>
              <span v-if="reference.list" class="flex-none text-12px">多行</span>
            </button>
            <ElEmpty
              v-if="filteredReferences.length === 0"
              :image-size="60"
              description="前面没有可以计算的题目"
            />
          </ElScrollbar>
        </div>
        <!-- 公式与试算 -->
        <div class="min-w-0 flex-1">
          <div class="mb-8px flex flex-wrap gap-4px">
            <ElButton
              v-for="name in SURVEY_FORMULA_FUNCTIONS"
              :key="name"
              size="small"
              class="!ml-0"
              @click="handleInsert(`${name}()`, -1)"
            >
              {{ name }}
            </ElButton>
            <ElButton
              v-for="operator in OPERATORS"
              :key="operator"
              size="small"
              class="!ml-0"
              @click="handleInsert(operator)"
            >
              {{ operator }}
            </ElButton>
          </div>
          <ElInput
            ref="inputRef"
            v-model="expression"
            type="textarea"
            :disabled="aiLoading"
            :rows="4"
            maxlength="1000"
            placeholder="点击左侧题目插入引用，例如：{单价} * {数量}"
            spellcheck="false"
          />
          <div class="my-8px min-h-20px text-12px leading-20px">
            <span v-if="error" class="text-[var(--el-color-danger)]">{{ error }}</span>
            <span v-else class="break-all text-[var(--el-text-color-secondary)]">
              {{ translateFormula(expression, questionMap, labels) }}
            </span>
          </div>
          <template v-if="!error">
            <div class="mb-6px font-600">试算</div>
            <ElScrollbar max-height="180px">
              <div v-for="token in tokens" :key="token" class="mb-6px flex items-center gap-8px">
                <span class="w-220px flex-none truncate" :title="referenceLabels.get(token)">
                  {{ referenceLabels.get(token) }}
                </span>
                <ElInput
                  v-model="samples[token]"
                  placeholder="输入数字，多行用逗号分隔"
                  class="min-w-0 flex-1"
                />
              </div>
            </ElScrollbar>
            <div class="mt-8px">
              结果：
              <span class="font-600 tabular-nums">{{ result ?? '空' }}</span>
              <span v-if="result !== null">{{ question.props?.unit }}</span>
            </div>
          </template>
          <div class="mt-8px text-12px leading-20px text-[var(--el-text-color-secondary)]">
            支持加减乘除、括号和函数。引用的题目都没有回答时结果为空，除数为 0 时结果为空。
          </div>
        </div>
      </div>
      <template #footer>
        <ElButton type="primary" :disabled="!!error || aiLoading" @click="handleConfirm"
          >确 定</ElButton
        >
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
    </Dialog>
  </div>
</template>
