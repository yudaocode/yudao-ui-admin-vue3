<!-- 问卷渲染器：逻辑显隐、分页、进度、校验与提交；填写、预览、回看、修改、查看结构共用 -->
<script lang="ts" setup>
import type {
  SurveyAnswers,
  SurveyAnswerValue,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/types'
import type { SurveyOcrFillItem } from '@/views/survey/utils'
import type { SurveyAnswerError, SurveyEvaluateResult } from '../schema'

import type {
  SurveyAnswerSheetItem,
  SurveyAreaLoader,
  SurveyDeptLoader,
  SurveyOcrRecognizer,
  SurveyOptionSearcher,
  SurveyQuota,
  SurveyRendererMode,
  SurveySmsSender,
  SurveyUploadFile,
  SurveyUserLoader,
  SurveyVoteStats
} from './types'

import { useElementSize } from '@vueuse/core'

import { cloneDeep, toPlainText } from '@/utils'
import { SurveyLogoPositionEnum, SurveyQuestionTypeEnum } from '@/utils/constants'
import { fillOcrAnswers } from '@/views/survey/utils'

import {
  applySetValueRules,
  asKeys,
  asMap,
  buildDrawnSchema,
  buildSlots,
  cleanAnswers,
  createShuffleSeed,
  evaluateLogic,
  getQuestionMap,
  getUndrawnPageKeys,
  getVisibleAnswer,
  isAnswerable,
  parsePipingReferences,
  readKey,
  renderPiping,
  shuffleSchema,
  SURVEY_GENERATED_TYPES
} from '../schema'
import AnswerSheet from './answer-sheet.vue'
import { createRenderContext, SURVEY_RENDER_CONTEXT } from './context'
import { buildPages } from './pagination'
import SurveyHeader from './survey-header.vue'
import { vSurveyHtml } from './survey-html'
import SurveyQuestionView from './survey-question-view.vue'
import { getSurveyRootStyle } from './theme-vars'
import { getQuestionErrors } from './validation'

defineOptions({ name: 'SurveyRenderer' })

const props = withDefaults(
  defineProps<{
    schema: SurveySchema // 问卷内容
    drawnQuestionKeys?: string[] | null // 随机抽中的题目 Key，没有开启抽题时为空
    modelValue?: SurveyAnswers // 答案
    mode?: SurveyRendererMode // 渲染模式
    quotas?: SurveyQuota[] // 名额余量
    serverTime?: number // 服务端时间，毫秒时间戳
    title?: string // 问卷标题
    description?: string // 问卷说明，支持富文本
    anonymous?: boolean // 是否匿名
    fields?: Record<string, number> // 字段权限，参见 SurveyShareQueryFieldPermissionEnum 枚举，仅修改模式使用
    uploadFile?: SurveyUploadFile // 上传方法，预览时不传，文件只留在页面
    loadAreaTree?: SurveyAreaLoader // 省市区数据
    loadUserList?: SurveyUserLoader // 可选成员，免登录页面不传，对应题目不可选择
    loadDeptList?: SurveyDeptLoader // 可选部门，免登录页面不传，对应题目不可选择
    searchOptions?: SurveyOptionSearcher // 搜索外部选项的方法，不传时只在已加载的选项中搜索
    sendSmsCode?: SurveySmsSender // 发送短信验证码的方法，仅填写模式使用
    ocrEnabled?: boolean // 后端是否已配置 OCR 服务商，没有配置时不展示识图按钮
    recognizeOcr?: SurveyOcrRecognizer // 识别图片的方法，预览时不传，识图按钮不可用
    voteStats?: SurveyVoteStats // 实时票数，预览时不传，使用示例票数
    maxUploadMb?: number // 单文件上限，单位 MB
    submitting?: boolean // 是否提交中
    submitText?: string // 提交按钮文案，缺省时使用问卷外观中的文案
    showSaveDraft?: boolean // 是否展示「暂存草稿」
    savingDraft?: boolean // 是否暂存中
  }>(),
  { mode: 'fill' }
)

const emit = defineEmits<{
  'page-change': [pageNo: number, pageCount: number]
  'save-draft': [answers: SurveyAnswers]
  submit: [answers: SurveyAnswers]
  'update:modelValue': [answers: SurveyAnswers]
}>()

const smsCodes = defineModel<Record<string, string>>('smsCodes', { default: () => ({}) }) // 短信验证码，题目 Key → 验证码；不属于答案，也不保存到草稿

const COMPACT_WIDTH = 640 // 容器窄于该宽度时使用手机布局
const SIDE_SHEET_WIDTH = 1232 // 容器不窄于该宽度时，问卷右侧的空白足够固定展示答题卡

const rootRef = shallowRef<HTMLElement>()
const { width } = useElementSize(rootRef)
const answers = shallowRef<SurveyAnswers>(props.modelValue ?? {})
const initialAnswers = cloneDeep(toRaw(props.modelValue) ?? {})
const checkedKeys = shallowRef(new Set<string>()) // 已校验过的题目，之后修改时即时更新错误
const pageId = ref('')
const pageIndex = ref(0)
const activeKey = ref('') // 最近操作的题目，用于在答题卡中标出当前位置
const recognizing = ref(0) // 识别中的图片数，不为 0 时不能翻页和提交
const shuffleSeed = ref(createShuffleSeed()) // 本轮作答的乱序种子，作答期间不变，避免顺序跳动
let matchedRuleIds = new Set<string>() // 当前成立的赋值规则编号

const isStructure = computed(() => props.mode === 'structure') // 展示全部题目与选项，不受显隐逻辑影响
const editable = computed(() => props.mode !== 'readonly' && !isStructure.value)
const contentSchema = computed(() => buildDrawnSchema(props.schema, props.drawnQuestionKeys)) // 实际作答的问卷内容，没有抽中的题目不参与展示、校验与求值
const undrawnPageKeys = computed(() => getUndrawnPageKeys(props.schema, props.drawnQuestionKeys)) // 所在页没有抽中任何题目的说明，不再展示
const displaySchema = computed(() =>
  props.mode === 'fill' || props.mode === 'preview'
    ? shuffleSchema(contentSchema.value, shuffleSeed.value)
    : contentSchema.value
) // 展示用的问卷内容，题目与选项可能乱序；逻辑求值与答案清洗仍用原题序
const compact = computed(() => width.value > 0 && width.value < COMPACT_WIDTH)
const result = computed<SurveyEvaluateResult>(() =>
  isStructure.value
    ? {
        visibleKeys: contentSchema.value.questions.map((question) => question.key),
        options: {},
        rows: {},
        finish: null,
        finishKey: null,
        formulas: {}
      }
    : evaluateLogic(contentSchema.value, answers.value)
)
const questionMap = computed(() => getQuestionMap(contentSchema.value))
const visibleKeys = computed(() => {
  const keys = result.value.visibleKeys.filter((key) => !undrawnPageKeys.value.has(key))
  return new Set(
    props.mode === 'edit' ? keys.filter((key) => (readKey(props.fields, key) ?? 0) > 0) : keys
  )
})
const visibleQuestions = computed(() =>
  displaySchema.value.questions.filter((question) => visibleKeys.value.has(question.key))
)
const answerableQuestions = computed(() =>
  visibleQuestions.value.filter((question) => isAnswerable(question.type))
)
const numberMap = computed(
  () => new Map(answerableQuestions.value.map((question, index) => [question.key, index + 1]))
)
const pages = computed(() =>
  buildPages(displaySchema.value.questions, visibleKeys.value, props.schema.style.paginationMode)
)
const currentPage = computed(() => pages.value[pageIndex.value])
const isLastPage = computed(() => pageIndex.value >= pages.value.length - 1)
const inputQuestions = computed(() =>
  answerableQuestions.value.filter((question) => !SURVEY_GENERATED_TYPES.includes(question.type))
) // 需要填写的题目；公式、随机编号由系统产生，不计入进度与答题卡
const progress = computed(() => {
  const questions = inputQuestions.value
  if (questions.length === 0) {
    return 100
  }
  return Math.round((questions.filter(isAnswered).length / questions.length) * 100)
})

const context = createRenderContext({
  mode: () => props.mode,
  compact: () => compact.value,
  popupContainer: rootRef,
  quotas: () => props.quotas,
  heldSlots: () => (props.mode === 'edit' ? buildSlots(contentSchema.value, initialAnswers) : []),
  selectedKeys: getSelectedKeys,
  serverTime: () => props.serverTime,
  maxUploadMb: () => props.maxUploadMb,
  uploadFile: () => props.uploadFile,
  loadAreaTree: () => props.loadAreaTree,
  loadUserList: () => props.loadUserList,
  loadDeptList: () => props.loadDeptList,
  voteStats: () => props.voteStats,
  searchOptions: () => props.searchOptions,
  sendSmsCode: () => props.sendSmsCode,
  smsCodes,
  ocrEnabled: () => !!props.ocrEnabled && (props.mode === 'preview' || !!props.recognizeOcr),
  recognizeOcr: handleRecognizeOcr,
  checkQuestion
})
provide(SURVEY_RENDER_CONTEXT, context)

const { t } = context
const busyText = computed(() => {
  if (context.pendingUploads.value > 0) {
    return t('uploading')
  }
  return recognizing.value > 0 ? t('ocrRecognizing') : ''
}) // 上传、识别的进度文案；不为空时不能翻页和提交，避免丢失结果
const submitLabel = computed(() => {
  if (busyText.value) {
    return busyText.value
  }
  if (props.submitting) {
    return t('submitting')
  }
  return props.submitText || props.schema.style.submitButtonText?.trim() || t('submit')
})

const errorMap = computed(() => {
  const map = new Map<string, SurveyAnswerError[]>()
  for (const question of answerableQuestions.value) {
    if (checkedKeys.value.has(question.key)) {
      const errors = getQuestionErrors(question, result.value, answers.value, context)
      if (errors.length > 0) {
        map.set(question.key, errors)
      }
    }
  }
  return map
})

const answerSheetVisible = computed(
  () => editable.value && !!props.schema.style.answerSheetVisible && inputQuestions.value.length > 0
)
const sideSheet = computed(() => width.value >= SIDE_SHEET_WIDTH)
const answerSheetItems = computed<SurveyAnswerSheetItem[]>(() => {
  if (!answerSheetVisible.value) {
    return []
  }
  return inputQuestions.value.map((question) => ({
    key: question.key,
    number: numberMap.value.get(question.key)!,
    title: toPlainText(
      renderPiping(question.title, contentSchema.value, answers.value, result.value)
    ),
    answered: isAnswered(question),
    missing:
      isQuestionEditable(question) &&
      getQuestionErrors(question, result.value, answers.value, context).some(
        (error) => error.code === 'REQUIRED'
      )
  }))
})
const currentKey = computed(() => {
  // 翻页后还没有操作时，以本页第一题为当前位置
  const questions = inputQuestions.value.filter((question) =>
    currentPage.value?.questions.some((item) => item.key === question.key)
  )
  return (questions.find((question) => question.key === activeKey.value) ?? questions[0])?.key
}) // 答题卡中的当前题目

/** 题目是否已作答 */
function isAnswered(question: SurveyQuestion): boolean {
  return getVisibleAnswer(question, result.value, answers.value) !== null
}

/** 获取题目当前选中的选项，不可见时为空 */
function getSelectedKeys(questionKey: string): string[] {
  const question = questionMap.value.get(questionKey)
  return asKeys(asMap(getVisibleAnswer(question, result.value, answers.value)).keys)
}

/** 题目是否可作答 */
function isQuestionEditable(question: SurveyQuestion): boolean {
  if (!editable.value || SURVEY_GENERATED_TYPES.includes(question.type)) {
    return false
  }
  return props.mode !== 'edit' || readKey(props.fields, question.key) === 2
}

/** 更新单题答案 */
function handleChange(question: SurveyQuestion, value: SurveyAnswerValue) {
  if (!isQuestionEditable(question)) {
    return
  }
  activeKey.value = question.key
  const data = { ...answers.value }
  if (value === undefined || value === null) {
    delete data[question.key]
  } else {
    data[question.key] = value
  }
  applyAnswers(data)
}

/** 应用修改后的答案，并执行赋值规则 */
function applyAnswers(data: SurveyAnswers) {
  const applied = applySetValueRules(contentSchema.value, data, matchedRuleIds, isQuestionEditable)
  matchedRuleIds = applied.matchedRuleIds
  answers.value = applied.answers
  emit('update:modelValue', applied.answers)
}

/** 识别图片并回填，返回已回填的题目；回填后立即校验，提示需要修改的内容 */
async function handleRecognizeOcr(questionKey: string, file: File): Promise<SurveyOcrFillItem[]> {
  if (!props.recognizeOcr) {
    return []
  }
  recognizing.value++
  try {
    const data = await props.recognizeOcr(questionKey, file)
    // 识别期间仍可作答，以最新的答案为准
    const filled = fillOcrAnswers(
      contentSchema.value,
      questionKey,
      data,
      answers.value,
      isQuestionEditable
    )
    if (filled.items.length > 0) {
      applyAnswers(filled.answers)
      filled.items.forEach((item) => checkQuestion(item.questionKey))
    }
    return filled.items
  } finally {
    recognizing.value--
  }
}

/** 记录当前成立的赋值规则；恢复的草稿、已提交的答卷不重新赋值，避免覆盖已修改的内容 */
function syncMatchedRules() {
  matchedRuleIds = applySetValueRules(
    contentSchema.value,
    answers.value,
    new Set(),
    () => false
  ).matchedRuleIds
}

/** 记录正在操作的题目 */
function handleFocus(event: FocusEvent) {
  const element = (event.target as HTMLElement).closest<HTMLElement>('[data-question-key]')
  if (element?.dataset.questionKey) {
    activeKey.value = element.dataset.questionKey
  }
}

/** 切换到指定页 */
function setPage(index: number) {
  const page = pages.value[index]
  if (!page || index === pageIndex.value) {
    return
  }
  pageIndex.value = index
  pageId.value = page.id
  emit('page-change', index + 1, pages.value.length)
}

/** 滚动到指定题目，必要时先翻页 */
async function scrollToQuestion(questionKey: string) {
  const index = pages.value.findIndex((page) =>
    page.questions.some((question) => question.key === questionKey)
  )
  if (index < 0) {
    return
  }
  activeKey.value = questionKey
  setPage(index)
  await nextTick()
  const element = Array.from(
    rootRef.value?.querySelectorAll<HTMLElement>('[data-question-key]') ?? []
  ).find((item) => item.dataset.questionKey === questionKey)
  element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  // 优先聚焦出错的单元格，没有标记时聚焦首个可操作元素
  const selector =
    'input:not(:disabled), textarea:not(:disabled), button:not(:disabled), [tabindex="0"]'
  const target =
    element?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
    element?.querySelector<HTMLElement>(selector)
  target?.focus({ preventScroll: true })
}

/** 立即校验单题，不改变当前位置 */
function checkQuestion(questionKey: string) {
  checkedKeys.value = new Set([...checkedKeys.value, questionKey])
}

/** 校验一组题目，并定位到首个错误 */
function validateQuestions(questions: SurveyQuestion[]): boolean {
  const targets = questions.filter(isQuestionEditable)
  checkedKeys.value = new Set([...checkedKeys.value, ...targets.map((question) => question.key)])
  const failed = targets.find((question) => errorMap.value.has(question.key))
  if (!failed) {
    return true
  }
  scrollToQuestion(failed.key)
  return false
}

/** 校验全部可见题目 */
function validate(): boolean {
  return validateQuestions(answerableQuestions.value)
}

/** 获取清洗后的答案：去掉隐藏题与无效选项，写入公式值 */
function getAnswers(): SurveyAnswers {
  return cloneDeep(cleanAnswers(contentSchema.value, result.value, answers.value))
}

/** 重新作答；修改模式恢复为打开时的答案 */
function reset() {
  answers.value = props.mode === 'edit' ? cloneDeep(initialAnswers) : {}
  syncMatchedRules()
  smsCodes.value = {}
  checkedKeys.value = new Set()
  activeKey.value = ''
  shuffleSeed.value = createShuffleSeed()
  pageId.value = pages.value[0]?.id ?? ''
  emit('update:modelValue', answers.value)
  setPage(0)
}

/** 翻页；向后翻页前先校验当前页 */
async function handlePage(step: -1 | 1) {
  if (step > 0 && editable.value && !validateQuestions(currentPage.value?.questions ?? [])) {
    return
  }
  setPage(pageIndex.value + step)
  await nextTick()
  rootRef.value?.scrollIntoView({ block: 'start' })
}

/** 提交 */
function handleSubmit() {
  if (props.submitting || props.savingDraft || !validate()) {
    return
  }
  emit('submit', getAnswers())
}

/** 暂存草稿；允许未填完，不校验 */
function handleSaveDraft() {
  emit('save-draft', answers.value)
}

/** 外部更新答案 */
watch(
  () => props.modelValue,
  (value) => {
    // 渲染器自身的修改会原样传回，此时赋值规则已处理过
    if (value !== answers.value) {
      answers.value = value ?? {}
      syncMatchedRules()
    }
  }
)

/** 打开问卷、更换内容后，以当前答案作为赋值规则的起点 */
watch(contentSchema, syncMatchedRules, { immediate: true })

/** 题目显隐变化后保持在原来的页；该页已不存在时退到相邻的页 */
watch(
  pages,
  (list) => {
    const index = list.findIndex((page) => page.id === pageId.value)
    pageIndex.value = index >= 0 ? index : Math.max(0, Math.min(pageIndex.value, list.length - 1))
    pageId.value = list[pageIndex.value]?.id ?? ''
  },
  { immediate: true }
)

/** 有文案引用省市区答案时提前加载地区名称 */
watch(
  () => props.schema,
  (schema) => {
    const keys = new Set(
      schema.questions
        .filter((item) => item.type === SurveyQuestionTypeEnum.ADDRESS)
        .map((item) => item.key)
    )
    if (
      keys.size > 0 &&
      parsePipingReferences(JSON.stringify(schema.questions)).some((key) => keys.has(key))
    ) {
      context.loadArea()
    }
  },
  { immediate: true }
)

/** 供父组件校验、取答案与重新作答 */
defineExpose({ validate, getAnswers, reset, scrollToQuestion })
</script>

<template>
  <div
    ref="rootRef"
    class="survey-root"
    :class="{ 'is-compact': compact }"
    :style="getSurveyRootStyle(schema.style)"
  >
    <div class="survey-paper">
      <SurveyHeader
        :schema="schema"
        :title="title"
        :description="description"
        :show-intro="pageIndex === 0"
      />
      <div v-if="editable && schema.style.showProgress" class="survey-progress">
        <div
          class="survey-progress__track"
          role="progressbar"
          :aria-label="t('progress')"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="progress"
        >
          <div class="survey-progress__bar" :style="{ width: `${progress}%` }"></div>
        </div>
        <span class="survey-progress__text">{{ progress }}%</span>
      </div>
      <AnswerSheet
        v-if="answerSheetVisible && !sideSheet"
        :items="answerSheetItems"
        :current-key="currentKey"
        :compact="compact"
        :disabled="submitting || !!busyText"
        @select="scrollToQuestion"
      />
      <div class="survey-body" @focusin="handleFocus">
        <div v-if="anonymous && editable" class="survey-tip">
          {{ t('anonymousTip') }}
        </div>
        <div
          v-if="schema.welcome && pageIndex === 0"
          v-survey-html="schema.welcome"
          class="survey-welcome"
        ></div>
        <div v-if="pages.length === 0" class="survey-empty">{{ t('noQuestions') }}</div>
        <SurveyQuestionView
          v-for="question in currentPage?.questions"
          :key="question.key"
          class="survey-body__item"
          :question="question"
          :schema="contentSchema"
          :mode="mode"
          :model-value="readKey(answers, question.key)"
          :disabled="!isQuestionEditable(question)"
          :number="numberMap.get(question.key)"
          :answers="isStructure ? undefined : answers"
          :result="result"
          :errors="errorMap.get(question.key)"
          @update:model-value="handleChange(question, $event)"
        />
        <slot name="before-submit" :last-page="isLastPage"></slot>
      </div>
      <div v-if="editable || pages.length > 1" class="survey-actions">
        <div v-if="errorMap.size > 0" class="survey-actions__error" aria-live="polite">
          {{ t('errorCount', { count: errorMap.size }) }}
        </div>
        <div class="survey-actions__buttons">
          <button
            v-if="pageIndex > 0"
            type="button"
            class="survey-button"
            :disabled="submitting || !!busyText"
            @click="handlePage(-1)"
          >
            {{ t('previousPage') }}
          </button>
          <span v-if="pages.length > 1" class="survey-actions__page">
            {{ pageIndex + 1 }} / {{ pages.length }}
          </span>
          <button
            v-if="showSaveDraft && editable"
            type="button"
            class="survey-button"
            :disabled="savingDraft || submitting || !!busyText"
            :aria-busy="savingDraft"
            @click="handleSaveDraft"
          >
            {{ savingDraft ? t('savingDraft') : t('saveDraft') }}
          </button>
          <button
            v-if="!isLastPage"
            type="button"
            class="survey-button is-primary"
            :disabled="!!busyText"
            @click="handlePage(1)"
          >
            {{ busyText || t('nextPage') }}
          </button>
          <button
            v-else-if="editable"
            type="button"
            class="survey-button is-primary"
            :disabled="submitting || !!busyText || savingDraft"
            :aria-busy="submitting || !!busyText"
            @click="handleSubmit"
          >
            {{ submitLabel }}
          </button>
        </div>
      </div>
      <div
        v-if="
          schema.style.footerText || schema.style.logoPosition === SurveyLogoPositionEnum.FOOTER
        "
        class="survey-footer"
      >
        <img
          v-if="schema.style.logoUrl && schema.style.logoPosition === SurveyLogoPositionEnum.FOOTER"
          :src="schema.style.logoUrl"
          alt="LOGO"
        />
        <div v-if="schema.style.footerText">{{ schema.style.footerText }}</div>
      </div>
    </div>
    <div v-if="answerSheetVisible && sideSheet" class="survey-side">
      <AnswerSheet
        side
        :items="answerSheetItems"
        :current-key="currentKey"
        :disabled="submitting || !!busyText"
        @select="scrollToQuestion"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.survey-root {
  position: relative;
  min-height: 100%;
  padding: 24px 16px 40px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--survey-text);
  background-attachment: var(--survey-bg-attachment);
  background-color: var(--survey-bg);
  background-image: var(--survey-bg-image);
  background-position: center top;
  background-repeat: var(--survey-bg-repeat);
  background-size: var(--survey-bg-size);
  box-sizing: border-box;
}

.survey-paper {
  max-width: 800px;
  margin: 0 auto;
  background: var(--survey-surface);
  border-radius: 8px;
}

// 问卷右侧的空白区，高度与问卷一致，答题卡在其中随滚动吸附
.survey-side {
  position: absolute;
  top: 24px;
  bottom: 40px;
  left: calc(50% + 416px);
  width: 200px;
}

.survey-progress {
  display: flex;
  padding: 12px 40px 0;
  align-items: center;
  gap: 12px;

  &__track {
    height: 6px;
    overflow: hidden;
    background: var(--survey-border);
    border-radius: 3px;
    flex: 1;
  }

  &__bar {
    height: 100%;
    background: var(--survey-progress);
    border-radius: 3px;
    transition: width 0.2s;
  }

  &__text {
    width: 40px;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--survey-text-secondary);
    text-align: right;
  }
}

.survey-body {
  padding: 24px 40px 8px;

  &__item + &__item {
    margin-top: 32px;
  }
}

.survey-tip {
  padding: 8px 12px;
  margin-bottom: 20px;
  font-size: 13px;
  color: var(--survey-text-secondary);
  border: 1px solid var(--survey-border);
  border-radius: 6px;
}

.survey-welcome {
  margin-bottom: 24px;

  :deep(img) {
    height: auto;
    max-width: 100%;
  }
}

.survey-empty {
  padding: 40px 0;
  color: var(--survey-text-secondary);
  text-align: center;
}

.survey-actions {
  padding: 24px 40px 32px;

  &__error {
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--el-color-danger);
    text-align: center;
  }

  &__buttons {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
  }

  &__page {
    font-variant-numeric: tabular-nums;
    color: var(--survey-text-secondary);
  }
}

.survey-button {
  height: 40px;
  min-width: 120px;
  padding: 0 20px;
  font-size: 15px;
  color: var(--survey-text);
  cursor: pointer;
  background: transparent;
  border: 1px solid var(--survey-border);
  border-radius: 6px;

  &.is-primary {
    color: var(--survey-on-primary);
    background: var(--survey-primary);
    border-color: var(--survey-primary);
  }

  &:hover:not(:disabled) {
    border-color: var(--el-color-primary-dark-2);
  }

  &:focus-visible {
    outline: 2px solid var(--survey-primary);
    outline-offset: 2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.survey-footer {
  padding: 0 40px 24px;
  font-size: 12px;
  color: var(--survey-text-secondary);
  text-align: center;

  img {
    display: block;
    max-width: 160px;
    max-height: 40px;
    margin: 0 auto 8px;
  }
}

.survey-root.is-compact {
  padding: 0;
  background-attachment: scroll; // 手机浏览器不支持固定背景

  .survey-paper {
    min-height: 100%;
    border-radius: 0;
  }

  .survey-progress {
    padding: 12px 16px 0;
  }

  .survey-body {
    padding: 16px 16px 8px;
  }

  .survey-actions {
    position: sticky;
    bottom: 0;
    z-index: 10;
    padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
    background: var(--survey-surface);
    border-top: 1px solid var(--survey-border);
  }

  .survey-button {
    height: 44px;
    min-width: 0;
    padding: 0 8px;
    white-space: nowrap;
    flex: 1;
  }

  .survey-footer {
    padding: 16px;
  }
}

@media print {
  .survey-actions,
  .survey-progress {
    display: none;
  }
}
</style>
