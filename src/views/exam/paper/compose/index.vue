<!-- 组卷页：固定大题挑题，随机大题配置抽题规则 -->
<script lang="ts" setup>
import type { ComposeQuestion, ComposeRule, ComposeSection } from './modules/section'

import type {
  ExamPaperComposeSaveReqVO,
  ExamPaperRespVO,
  ExamPaperRuleStockRespVO
} from '@/api/exam/paper'
import type { ExamQuestionRespVO } from '@/api/exam/question'

import { useDebounceFn, useEventListener } from '@vueuse/core'

import {
  getPaperCompose,
  getPaperRuleStockList,
  publishPaper,
  updatePaperCompose
} from '@/api/exam/paper'
import { parseId } from '@/utils'
import {
  DICT_TYPE,
  ExamPaperModeEnum,
  ExamPaperStatusEnum,
  ExamQuestionTypeEnum
} from '@/utils/constants'
import { checkPermi } from '@/utils/permission'

import PaperPreview from '../modules/preview.vue'
import QuestionPanel from './modules/question-panel.vue'
import QuestionSelect from './modules/question-select.vue'
import RulePanel from './modules/rule-panel.vue'
import ScoreForm from './modules/score-form.vue'
import ScoreRuleForm from './modules/score-rule-form.vue'
import { getSectionCount, getSectionScore, sumScore } from './modules/section'
import SectionList from './modules/section-list.vue'

defineOptions({ name: 'ExamPaperCompose' })

const route = useRoute()
const router = useRouter()
const message = useMessage()

const paperId = computed(() => parseId(route.query.id) ?? 0) // 试卷编号；不合法时为 0，加载时提示并返回列表
const loading = ref(true)
const saving = ref(false)
const paper = ref<ExamPaperRespVO>()
const sections = ref<ComposeSection[]>([])
const activeKey = ref('') // 当前编辑的大题标识
const savedContent = ref('') // 上次保存的内容，用于判断是否有未保存的修改
const stocks = ref<ExamPaperRuleStockRespVO[]>([])
const stockLoading = ref(false)
let stockNo = 0 // 余量试算的序号，只展示最后一次的结果

const questionSelectRef = ref<InstanceType<typeof QuestionSelect>>()
const scoreFormRef = ref<InstanceType<typeof ScoreForm>>()
const scoreRuleFormRef = ref<InstanceType<typeof ScoreRuleForm>>()
const previewRef = ref<InstanceType<typeof PaperPreview>>()

const editable = computed(
  () => paper.value?.status === ExamPaperStatusEnum.DRAFT && checkPermi(['exam:paper:update'])
)
const canEdit = computed(() => editable.value && !saving.value)
const activeIndex = computed(() => sections.value.findIndex((item) => item.key === activeKey.value))
const activeSection = computed<ComposeSection | undefined>(() => sections.value[activeIndex.value])
const allQuestions = computed(() => sections.value.flatMap((section) => section.questions))
const allRules = computed(() => sections.value.flatMap((section) => section.rules))
const totalScore = computed(() => sumScore(sections.value.map(getSectionScore)))
const totalCount = computed(() =>
  sections.value.reduce((sum, section) => sum + getSectionCount(section), 0)
)
const manualScore = computed(() =>
  sumScore(
    sections.value.flatMap((section) => [
      ...section.questions
        .filter((item) => item.questionType === ExamQuestionTypeEnum.ESSAY)
        .map((item) => item.score),
      ...section.rules
        .filter((rule) => rule.questionType === ExamQuestionTypeEnum.ESSAY)
        .map((rule) => rule.score * rule.questionCount)
    ])
  )
) // 随机规则抽取的简答题，是否自动判分取决于抽到的试题，因此按人工估算
const invalidCount = computed(() => allQuestions.value.filter((item) => !item.valid).length)
const notEnoughCount = computed(() => stocks.value.filter((item) => !item.enough).length)
const emptyBankCount = computed(() => allRules.value.filter((rule) => !rule.bankId).length) // 没有选择题库的规则数
/** 抽题规则与可用题量的映射：余量按填写完整的规则顺序返回，未填写完整的规则没有余量 */
const ruleStockMap = computed(() => {
  const map = new Map<ComposeRule, ExamPaperRuleStockRespVO>()
  allRules.value
    .filter((rule) => rule.bankId && rule.questionCount && rule.score)
    .forEach((rule, index) => {
      if (stocks.value[index]) {
        map.set(rule, stocks.value[index])
      }
    })
  return map
})
const saveData = computed<ExamPaperComposeSaveReqVO>(() => ({
  id: paperId.value,
  sections: sections.value.map(({ key, title, mode }) => ({ key, title, mode })),
  rules: sections.value.flatMap((section) =>
    section.rules.map(
      ({ bankId, knowledgeId, questionType, difficulty, questionCount, score }) => ({
        sectionKey: section.key,
        bankId: bankId ?? 0, // 未选择题库时为 0，保存前由 validateCompose 拦截
        knowledgeId,
        questionType,
        difficulty,
        questionCount,
        score
      })
    )
  ),
  questions: sections.value.flatMap((section) =>
    section.questions.map(({ questionId, score, scoreRule }) => ({
      sectionKey: section.key,
      questionId,
      score,
      scoreRule
    }))
  )
}))
const dirty = computed(() => editable.value && getContent() !== savedContent.value)

/** 用于对比是否有未保存修改的内容 */
function getContent() {
  return JSON.stringify(saveData.value)
}

/** 加载组卷信息 */
async function loadCompose() {
  const id = paperId.value
  if (!id) {
    message.warning('试卷编号不正确')
    await router.push({ name: 'ExamPaper' })
    return
  }
  loading.value = true
  try {
    const data = await getPaperCompose(id)
    // 加载期间已离开页面或切换试卷
    if (id !== paperId.value) {
      return
    }
    if (!data) {
      message.warning('试卷不存在或已删除')
      await router.push({ name: 'ExamPaper' })
      return
    }
    paper.value = data.paper
    sections.value = data.sections.map((section) => ({
      ...section,
      questions: data.questions.filter((item) => item.sectionKey === section.key),
      rules: data.rules
        .filter((rule) => rule.sectionKey === section.key)
        .map((rule) => ({ ...rule, difficulty: rule.difficulty || undefined })) // 0 表示不限，编辑时置空
    }))
    if (!activeSection.value) {
      activeKey.value = sections.value[0]?.key ?? ''
    }
    savedContent.value = getContent()
  } finally {
    if (id === paperId.value) {
      loading.value = false
    }
  }
}

/** 打开挑题弹窗：已在试卷中的试题不能重复选择 */
function handleQuestionSelect() {
  questionSelectRef.value?.open(allQuestions.value.map((item) => item.questionId))
}

/** 添加选中的试题 */
function handleQuestionAdd(questions: ExamQuestionRespVO[]) {
  activeSection.value?.questions.push(
    ...questions.map((question) => ({
      questionId: question.id,
      questionType: question.type,
      difficulty: question.difficulty,
      stemText: question.stemText,
      score: question.defaultScore,
      scoreRule: undefined,
      defaultScoreRule: question.scoreRule,
      valid: true
    }))
  )
}

/** 批量设置分值：大题内的固定试题统一设置每题分值 */
function handleScoreBatch(score: number) {
  activeSection.value!.questions.forEach((question) => (question.score = score))
}

/** 修改试题的判分规则 */
function handleScoreRule(question: ComposeQuestion) {
  scoreRuleFormRef.value?.open(question)
}

/** 试算全部抽题规则的余量，规则之间、规则与固定题之间会互相占用 */
async function loadStocks() {
  if (!editable.value) {
    stocks.value = []
    stockLoading.value = false
    return
  }
  const currentNo = ++stockNo
  const rules = saveData.value.rules.filter(
    (rule) => rule.bankId && rule.questionCount && rule.score
  )
  if (rules.length === 0) {
    stocks.value = []
    stockLoading.value = false
    return
  }
  try {
    const data = await getPaperRuleStockList({
      rules,
      questionIds: allQuestions.value.map((item) => item.questionId)
    })
    if (currentNo === stockNo) {
      stocks.value = data
    }
  } finally {
    if (currentNo === stockNo) {
      stockLoading.value = false
    }
  }
}
const loadStocksDebounced = useDebounceFn(loadStocks, 500)

/** 校验组卷内容，返回错误提示 */
function validateCompose(): string | undefined {
  for (const section of sections.value) {
    if (!section.title.trim()) {
      return '大题标题不能为空'
    }
    if (section.rules.some((rule) => !rule.bankId)) {
      return `「${section.title}」的抽题规则没有选择题库`
    }
    if (section.rules.some((rule) => !rule.questionCount || rule.questionCount < 1)) {
      return `「${section.title}」的抽题规则没有设置抽题数`
    }
    if (
      section.questions.some((item) => !item.score) ||
      section.rules.some((rule) => !rule.score)
    ) {
      return `「${section.title}」中有试题没有设置分值`
    }
  }
  return undefined
}

/** 保存组卷 */
async function handleSave() {
  const error = validateCompose()
  if (error) {
    message.warning(error)
    return false
  }
  const payload = saveData.value
  const submittedContent = getContent()
  saving.value = true
  try {
    await updatePaperCompose(payload)
    savedContent.value = submittedContent
    message.success('保存成功')
    return true
  } finally {
    saving.value = false
  }
}

/** 发布试卷：有修改时先保存 */
async function handlePublish() {
  const id = paperId.value
  if (dirty.value && !(await handleSave())) {
    return
  }
  try {
    await message.confirm('发布后不能再修改试题与分值，确认发布吗？')
  } catch {
    return
  }
  saving.value = true
  try {
    await publishPaper(id)
    message.success('发布成功')
    await router.push({ name: 'ExamPaper' })
  } finally {
    saving.value = false
  }
}

/** 预览试卷：预览的是已保存的内容 */
async function handlePreview() {
  if (dirty.value && !(await handleSave())) {
    return
  }
  previewRef.value?.open(paperId.value)
}

/** 有未保存的修改时，阻止关闭或刷新浏览器 */
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (dirty.value) {
    event.preventDefault()
    event.returnValue = '' // 兼容旧版浏览器：需要设置 returnValue 才会弹出确认框
  }
}

/** 抽题规则或固定试题变化时，重新试算可用题量 */
watch(
  () => JSON.stringify([saveData.value.rules, allQuestions.value.map((item) => item.questionId)]),
  () => {
    if (!editable.value) {
      return
    }
    // 保留旧的余量直到新结果返回，避免提示与可用题量反复消失；没有规则时才清空
    if (allRules.value.length === 0) {
      stocks.value = []
    }
    stockLoading.value = true
    loadStocksDebounced()
  }
)

/** 有未保存的修改时，阻止关闭或刷新浏览器 */
useEventListener(window, 'beforeunload', handleBeforeUnload)

/** 有未保存的修改时，离开页面或切换试卷前确认 */
async function confirmLeave() {
  if (!dirty.value) {
    return true
  }
  try {
    await message.confirm('组卷内容还没有保存，确认离开吗？')
    return true
  } catch {
    return false
  }
}
onBeforeRouteLeave(confirmLeave)
onBeforeRouteUpdate(confirmLeave)

/** 地址中的试卷编号变化时，清空原试卷并重新加载 */
watch(paperId, async () => {
  if (route.name !== 'ExamPaperCompose') {
    return
  }
  paper.value = undefined
  sections.value = []
  stocks.value = []
  stockNo++
  stockLoading.value = false
  await loadCompose()
})

/** 初始化 */
onMounted(loadCompose)
</script>

<template>
  <div v-loading="loading">
    <!-- 顶部：试卷概况与操作 -->
    <ContentWrap>
      <div class="flex flex-wrap items-center justify-between gap-10px">
        <div class="flex flex-wrap items-center gap-10px">
          <span class="text-18px font-bold">{{ paper?.name }}</span>
          <DictTag v-if="paper" :type="DICT_TYPE.EXAM_PAPER_STATUS" :value="paper.status" />
          <ElTag v-if="dirty" type="warning" disable-transitions>未保存</ElTag>
        </div>
        <div>
          <ElButton :loading="saving" @click="handlePreview">预览</ElButton>
          <template v-if="editable">
            <ElButton :disabled="!dirty" :loading="saving" type="primary" @click="handleSave">
              保存
            </ElButton>
            <ElButton
              v-hasPermi="['exam:paper:publish']"
              :loading="saving"
              type="success"
              @click="handlePublish"
            >
              发布
            </ElButton>
          </template>
        </div>
      </div>
      <div class="mt-10px flex flex-wrap items-center gap-20px">
        <span>总题数：{{ totalCount }}</span>
        <span>总分：{{ totalScore }}</span>
        <span>其中简答题：{{ manualScore }} 分</span>
        <ElTag v-if="invalidCount" type="danger" disable-transitions>
          {{ invalidCount }} 道试题已失效，请替换
        </ElTag>
        <template v-if="editable">
          <ElTag v-if="notEnoughCount" type="danger" disable-transitions>
            {{ notEnoughCount }} 条规则题量不足
          </ElTag>
          <ElTag v-else-if="emptyBankCount" type="warning" disable-transitions>
            {{ emptyBankCount }} 条规则没有选择题库
          </ElTag>
          <ElTag
            v-else-if="allRules.length > 0 && !stockLoading && stocks.length === allRules.length"
            type="success"
            disable-transitions
          >
            随机题量充足
          </ElTag>
        </template>
      </div>
      <ElAlert
        v-if="paper && !editable"
        :closable="false"
        class="mt-10px"
        title="试卷已发布或没有编辑权限，只能查看；需要修改时，请复制为新试卷"
        type="info"
        show-icon
      />
    </ContentWrap>

    <ElRow :gutter="16">
      <!-- 左侧：大题 -->
      <ElCol :span="6" :xs="24">
        <SectionList
          v-model="sections"
          v-model:active-key="activeKey"
          :disabled="!canEdit"
          :editable="editable"
        />
      </ElCol>

      <!-- 右侧：大题内容；切换大题时重建面板，清空勾选的试题 -->
      <ElCol :span="18" :xs="24">
        <ContentWrap v-if="activeSection">
          <QuestionPanel
            v-if="activeSection.mode === ExamPaperModeEnum.FIXED"
            :key="activeSection.key"
            v-model:section="sections[activeIndex]"
            :disabled="!canEdit"
            :editable="editable"
            @score-batch="scoreFormRef?.open()"
            @score-rule="handleScoreRule"
            @select="handleQuestionSelect"
          />
          <RulePanel
            v-else
            :key="activeSection.key"
            v-model:section="sections[activeIndex]"
            :disabled="!canEdit"
            :editable="editable"
            :stock-map="ruleStockMap"
          />
        </ContentWrap>
      </ElCol>
    </ElRow>
  </div>

  <!-- 挑题弹窗 -->
  <QuestionSelect ref="questionSelectRef" @confirm="handleQuestionAdd" />
  <!-- 批量设分弹窗 -->
  <ScoreForm ref="scoreFormRef" @confirm="handleScoreBatch" />
  <!-- 判分规则弹窗 -->
  <ScoreRuleForm ref="scoreRuleFormRef" />
  <!-- 预览弹窗 -->
  <PaperPreview ref="previewRef" />
</template>
