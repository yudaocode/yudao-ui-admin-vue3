<!-- 组卷页：固定大题挑题，随机大题配置抽题规则 -->
<script lang="ts" setup>
// TODO@AI：这个界面挺复杂的，有必要拆分多个 modules 么？
import type {
  ExamPaperComposeQuestionRespVO,
  ExamPaperComposeSaveReqVO,
  ExamPaperComposeSaveRuleReqVO,
  ExamPaperRespVO,
  ExamPaperRuleStockRespVO
} from '@/api/exam/paper'
import type { ExamQuestionRespVO } from '@/api/exam/question'

import { useDebounceFn, useEventListener } from '@vueuse/core'
import draggable from 'vuedraggable'

import {
  getPaperCompose,
  getPaperRuleStockList,
  publishPaper,
  updatePaperCompose
} from '@/api/exam/paper'
import { parseId } from '@/utils'
import {
  DICT_TYPE,
  ExamCategoryTypeEnum,
  ExamPaperModeEnum,
  ExamPaperStatusEnum,
  ExamQuestionTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import { ExamBankSelect } from '@/views/exam/bank/components'
import { ExamCategorySelect } from '@/views/exam/category/components'

import PaperPreview from '../modules/preview.vue'
import QuestionSelect from './modules/question-select.vue'
import ScoreForm from './modules/score-form.vue'
import ScoreRuleForm from './modules/score-rule-form.vue'

defineOptions({ name: 'ExamPaperCompose' })

/** 固定试题 */
type ComposeQuestion = Omit<ExamPaperComposeQuestionRespVO, 'sectionKey'>

/** 抽题规则 */
type ComposeRule = Omit<ExamPaperComposeSaveRuleReqVO, 'bankId' | 'sectionKey'> & {
  bankId?: number // 题库编号；新增规则时为空，保存前必须选择
  bankName?: string // 题库名称，只读展示用
  knowledgeName?: string // 知识点名称，只读展示用
}

/** 大题：固定大题使用 questions，随机大题使用 rules */
interface ComposeSection {
  key: string // 大题标识，创建后不变
  title: string // 大题标题
  mode: number // 出题方式，参见 ExamPaperModeEnum 枚举
  questions: ComposeQuestion[] // 固定试题列表
  rules: ComposeRule[] // 抽题规则列表
}

const route = useRoute()
const router = useRouter()
const message = useMessage()

const paperId = parseId(route.params.paperId) ?? 0 // 试卷编号；不合法时为 0，加载时提示并返回列表
const loading = ref(true)
const saving = ref(false)
const paper = ref<ExamPaperRespVO>()
const sections = ref<ComposeSection[]>([])
const activeKey = ref('') // 当前编辑的大题标识
const savedContent = ref('') // 上次保存的内容，用于判断是否有未保存的修改
const stocks = ref<ExamPaperRuleStockRespVO[]>([])
const stockLoading = ref(false)
const checkedIds = ref<number[]>([])
let stockNo = 0 // 余量试算的序号，只展示最后一次的结果

const questionSelectRef = ref<InstanceType<typeof QuestionSelect>>()
const scoreFormRef = ref<InstanceType<typeof ScoreForm>>()
const scoreRuleFormRef = ref<InstanceType<typeof ScoreRuleForm>>()
const previewRef = ref<InstanceType<typeof PaperPreview>>()

const editable = computed(
  () => paper.value?.status === ExamPaperStatusEnum.DRAFT && checkPermi(['exam:paper:update'])
)
const canEdit = computed(() => editable.value && !saving.value)
const activeSection = computed(() => sections.value.find((item) => item.key === activeKey.value))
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
const saveData = computed<ExamPaperComposeSaveReqVO>(() => ({
  id: paperId,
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
})) // TODO @AI：是不是 formData 更符合项目的风格噢？只是讨论；
const dirty = computed(() => editable.value && getContent() !== savedContent.value)

/** 用于对比是否有未保存修改的内容 */
function getContent() {
  return JSON.stringify(saveData.value)
}

/** 分值求和；转换为分计算，避免浮点误差 */
function sumScore(scores: number[]) {
  return scores.reduce((sum, score) => sum + Math.round((score || 0) * 100), 0) / 100
}

/** 大题的总分 */
function getSectionScore(section: ComposeSection) {
  return section.mode === ExamPaperModeEnum.FIXED
    ? sumScore(section.questions.map((item) => item.score))
    : sumScore(section.rules.map((rule) => rule.score * rule.questionCount))
}

/** 大题的题数 */
function getSectionCount(section: ComposeSection) {
  return section.mode === ExamPaperModeEnum.FIXED
    ? section.questions.length
    : section.rules.reduce((sum, rule) => sum + rule.questionCount, 0)
}

/** 加载组卷信息 */
async function loadCompose() {
  if (!paperId) {
    message.warning('试卷编号不正确')
    await router.push({ name: 'ExamPaper' })
    return
  }
  loading.value = true
  try {
    const data = await getPaperCompose(paperId)
    if (!data) {
      message.warning('试卷不存在或已删除')
      await router.push({ name: 'ExamPaper' })
      return
    }
    paper.value = data.paper
    // TODO @AI：加载这么高，是不是复杂了？agents md 里怎么约束这个情况的呀。
    sections.value = data.sections.map((section) => ({
      key: section.key!,
      title: section.title ?? '',
      mode: section.mode!,
      questions: data.questions.filter((item) => item.sectionKey === section.key),
      rules: data.rules
        .filter((rule) => rule.sectionKey === section.key)
        .map((rule) => ({
          bankId: rule.bankId,
          bankName: rule.bankName,
          knowledgeId: rule.knowledgeId ?? 0,
          knowledgeName: rule.knowledgeName,
          questionType: rule.questionType,
          difficulty: rule.difficulty || undefined, // 0 表示不限，编辑时置空
          questionCount: rule.questionCount,
          score: rule.score
        }))
    }))
    if (!activeSection.value) {
      activeKey.value = sections.value[0]?.key ?? ''
    }
    savedContent.value = getContent()
  } finally {
    loading.value = false
  }
}

/** 新增大题 */
function handleSectionAdd(mode: number) {
  const key = `s${Date.now().toString(36)}`
  const title = mode === ExamPaperModeEnum.FIXED ? '固定大题' : '随机大题'
  sections.value.push({ key, title, mode, questions: [], rules: [] })
  activeKey.value = key
  if (mode === ExamPaperModeEnum.RANDOM) {
    handleRuleAdd()
  }
}

/** 删除大题 */
async function handleSectionDelete(section: ComposeSection) {
  if (getSectionCount(section) > 0) {
    try {
      await message.confirm(`确认要删除「${section.title}」以及其中的试题吗？`)
    } catch {
      return
    }
  }
  sections.value = sections.value.filter((item) => item.key !== section.key)
  if (activeKey.value === section.key) {
    activeKey.value = sections.value[0]?.key ?? ''
  }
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

/** 记录勾选的试题 */
function handleCheck(questionId: number, checked: boolean) {
  checkedIds.value = checked
    ? [...checkedIds.value, questionId]
    : checkedIds.value.filter((id) => id !== questionId)
}

/** 移除勾选的试题 */
function handleQuestionDelete(ids: number[]) {
  const section = activeSection.value!
  section.questions = section.questions.filter((item) => !ids.includes(item.questionId))
  checkedIds.value = checkedIds.value.filter((id) => !ids.includes(id))
}

/** 批量设置分值：大题内的固定试题统一设置每题分值 */
function handleScoreBatch(score: number) {
  activeSection.value!.questions.forEach((question) => (question.score = score))
}

/** 修改试题的判分规则 */
function handleScoreRule(question: ComposeQuestion) {
  scoreRuleFormRef.value?.open(question)
}

/** 新增抽题规则 */
function handleRuleAdd() {
  activeSection.value?.rules.push({
    bankId: undefined,
    knowledgeId: 0,
    questionType: ExamQuestionTypeEnum.SINGLE,
    difficulty: undefined,
    questionCount: 5,
    score: 2
  })
}

/** 查询抽题规则的余量；规则未填写完整时不展示 */
function getRuleStock(rule: ComposeRule) {
  const index = allRules.value
    .filter((item) => item.bankId && item.questionCount && item.score)
    .indexOf(rule)
  return index < 0 ? undefined : stocks.value[index]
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
    await publishPaper(paperId)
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
  previewRef.value?.open(paperId)
}

/** 有未保存的修改时，阻止关闭或刷新浏览器 */
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (dirty.value) {
    event.preventDefault()
    event.returnValue = '' // 兼容旧版浏览器：需要设置 returnValue 才会弹出确认框
  }
}

/** 切换大题时，清空勾选的试题 */
watch(activeKey, () => (checkedIds.value = []))

/** 抽题规则或固定试题变化时，重新试算可用题量 */
// TODO @AI：下面的是不是要空行噢？useEventListener、onBeforeRouteLeave；agents md 怎么规定的？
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
useEventListener(window, 'beforeunload', handleBeforeUnload)
onBeforeRouteLeave(async () => {
  if (!dirty.value) {
    return true
  }
  try {
    await message.confirm('组卷内容还没有保存，确认离开吗？')
    return true
  } catch {
    return false
  }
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
        <ContentWrap title="大题">
          <draggable
            v-model="sections"
            :disabled="!canEdit"
            handle=".drag-handle"
            item-key="key"
            :animation="200"
          >
            <template #item="{ element }">
              <div
                class="mb-8px flex cursor-pointer items-center gap-10px rounded-6px border border-solid p-10px"
                :class="
                  element.key === activeKey
                    ? 'border-[var(--el-color-primary)] bg-[var(--el-color-primary-light-9)]'
                    : 'border-[var(--el-border-color-lighter)]'
                "
                @click="activeKey = element.key"
              >
                <Icon v-if="editable" icon="ep:rank" class="drag-handle cursor-move" />
                <div class="min-w-0 flex-1">
                  <div class="truncate font-bold">{{ element.title }}</div>
                  <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
                    {{ element.mode === ExamPaperModeEnum.FIXED ? '固定' : '随机' }}
                    · {{ getSectionCount(element) }} 题 · {{ getSectionScore(element) }} 分
                  </div>
                </div>
                <ElButton
                  v-if="editable"
                  :disabled="!canEdit"
                  link
                  type="danger"
                  @click.stop="handleSectionDelete(element)"
                >
                  删除
                </ElButton>
              </div>
            </template>
          </draggable>
          <ElEmpty v-if="sections.length === 0" :image-size="60" description="请先新增大题" />
          <div v-if="editable" class="mt-10px flex">
            <ElButton
              :disabled="!canEdit"
              class="flex-1"
              plain
              @click="handleSectionAdd(ExamPaperModeEnum.FIXED)"
            >
              + 固定大题
            </ElButton>
            <ElButton
              :disabled="!canEdit"
              class="flex-1"
              plain
              @click="handleSectionAdd(ExamPaperModeEnum.RANDOM)"
            >
              + 随机大题
            </ElButton>
          </div>
        </ContentWrap>
      </ElCol>

      <!-- 右侧：大题内容 -->
      <ElCol :span="18" :xs="24">
        <ContentWrap v-if="activeSection">
          <div class="mb-15px flex flex-wrap items-center gap-10px">
            <ElInput
              v-model="activeSection.title"
              :disabled="!canEdit"
              :maxlength="100"
              class="!w-300px"
              placeholder="请输入大题标题"
            />
            <DictTag :type="DICT_TYPE.EXAM_PAPER_MODE" :value="activeSection.mode" />
            <template v-if="editable && activeSection.mode === ExamPaperModeEnum.FIXED">
              <ElButton
                :disabled="!canEdit"
                type="primary"
                plain
                @click="questionSelectRef?.open(allQuestions.map((item) => item.questionId))"
              >
                从题库挑题
              </ElButton>
              <ElButton
                plain
                :disabled="!canEdit || activeSection.questions.length === 0"
                @click="scoreFormRef?.open()"
              >
                批量设分
              </ElButton>
              <ElButton
                plain
                type="danger"
                :disabled="!canEdit || checkedIds.length === 0"
                @click="handleQuestionDelete(checkedIds)"
              >
                移除所选
              </ElButton>
            </template>
            <ElButton
              v-else-if="editable"
              :disabled="!canEdit"
              type="primary"
              plain
              @click="handleRuleAdd"
            >
              新增规则
            </ElButton>
          </div>

          <!-- 固定大题 -->
          <template v-if="activeSection.mode === ExamPaperModeEnum.FIXED">
            <draggable
              v-model="activeSection.questions"
              :disabled="!canEdit"
              handle=".drag-handle"
              item-key="questionId"
              :animation="200"
            >
              <template #item="{ element, index }">
                <div
                  class="mb-8px flex items-center gap-10px rounded-6px border border-solid p-10px"
                  :class="
                    element.valid
                      ? 'border-[var(--el-border-color-lighter)]'
                      : 'border-[var(--el-color-danger-light-5)] bg-[var(--el-color-danger-light-9)]'
                  "
                >
                  <ElCheckbox
                    v-if="editable"
                    :model-value="checkedIds.includes(element.questionId)"
                    @change="handleCheck(element.questionId, !!$event)"
                  />
                  <Icon v-if="editable" icon="ep:rank" class="drag-handle cursor-move" />
                  <span class="w-30px flex-none text-center">{{ index + 1 }}</span>
                  <DictTag
                    :type="DICT_TYPE.EXAM_QUESTION_TYPE"
                    :value="element.questionType"
                    class="flex-none"
                  />
                  <span class="min-w-0 flex-1 truncate" :title="element.stemText">
                    {{ element.stemText }}
                  </span>
                  <ElTag v-if="!element.valid" type="danger">已失效</ElTag>
                  <ElInputNumber
                    v-model="element.score"
                    :disabled="!canEdit"
                    :min="0.01"
                    :max="1000"
                    :precision="2"
                    class="!w-110px flex-none"
                    controls-position="right"
                  />
                  <ElButton
                    v-if="editable"
                    :type="element.scoreRule ? 'warning' : 'primary'"
                    :disabled="
                      !canEdit ||
                      element.questionType === ExamQuestionTypeEnum.SINGLE ||
                      element.questionType === ExamQuestionTypeEnum.JUDGE
                    "
                    link
                    @click="handleScoreRule(element)"
                  >
                    {{ element.scoreRule ? '已改规则' : '判分规则' }}
                  </ElButton>
                  <ElButton
                    v-if="editable"
                    :disabled="!canEdit"
                    class="!ml-0"
                    link
                    type="danger"
                    @click="handleQuestionDelete([element.questionId])"
                  >
                    移除
                  </ElButton>
                </div>
              </template>
            </draggable>
            <ElEmpty v-if="activeSection.questions.length === 0" description="请从题库挑题" />
          </template>

          <!-- 随机大题 -->
          <template v-else>
            <ElTable :data="activeSection.rules">
              <ElTableColumn label="题库" min-width="144">
                <template #default="scope">
                  <ExamBankSelect
                    v-if="editable"
                    v-model="scope.row.bankId"
                    :clearable="false"
                    :disabled="!canEdit"
                  />
                  <span v-else>{{ scope.row.bankName }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn label="知识点" min-width="120">
                <template #default="scope">
                  <ExamCategorySelect
                    v-if="editable"
                    v-model="scope.row.knowledgeId"
                    :disabled="!canEdit"
                    :type="ExamCategoryTypeEnum.KNOWLEDGE"
                    placeholder="不限"
                  />
                  <span v-else>{{ scope.row.knowledgeName || '不限' }}</span>
                </template>
              </ElTableColumn>
              <ElTableColumn label="题型" width="116">
                <template #default="scope">
                  <ElSelect v-model="scope.row.questionType" :disabled="!canEdit">
                    <ElOption
                      v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_TYPE)"
                      :key="dict.value"
                      :label="dict.label"
                      :value="dict.value"
                    />
                  </ElSelect>
                </template>
              </ElTableColumn>
              <ElTableColumn label="难度" width="100">
                <template #default="scope">
                  <ElSelect
                    v-model="scope.row.difficulty"
                    :disabled="!canEdit"
                    clearable
                    placeholder="不限"
                  >
                    <ElOption
                      v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_DIFFICULTY)"
                      :key="dict.value"
                      :label="dict.label"
                      :value="dict.value"
                    />
                  </ElSelect>
                </template>
              </ElTableColumn>
              <ElTableColumn label="抽题数" width="104">
                <template #default="scope">
                  <ElInputNumber
                    v-model="scope.row.questionCount"
                    :disabled="!canEdit"
                    :min="1"
                    :max="300"
                    :precision="0"
                    class="!w-80px"
                    controls-position="right"
                  />
                </template>
              </ElTableColumn>
              <ElTableColumn label="每题分值" width="119">
                <template #default="scope">
                  <ElInputNumber
                    v-model="scope.row.score"
                    :disabled="!canEdit"
                    :min="0.01"
                    :max="1000"
                    :precision="2"
                    class="!w-95px"
                    controls-position="right"
                  />
                </template>
              </ElTableColumn>
              <ElTableColumn v-if="editable" label="可用题量" align="center" width="96">
                <template #default="scope">
                  <ElTooltip
                    v-if="getRuleStock(scope.row)"
                    :content="`符合条件 ${getRuleStock(scope.row)!.totalCount} 题，扣除固定题与重叠规则后可用 ${getRuleStock(scope.row)!.availableCount} 题`"
                  >
                    <ElTag
                      :type="getRuleStock(scope.row)!.enough ? 'success' : 'danger'"
                      disable-transitions
                    >
                      余 {{ getRuleStock(scope.row)!.availableCount }} 题
                    </ElTag>
                  </ElTooltip>
                </template>
              </ElTableColumn>
              <ElTableColumn v-if="editable" label="操作" align="center" width="60">
                <template #default="scope">
                  <ElButton
                    :disabled="!canEdit"
                    link
                    type="danger"
                    @click="activeSection.rules.splice(scope.$index, 1)"
                  >
                    删除
                  </ElButton>
                </template>
              </ElTableColumn>
            </ElTable>
          </template>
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
