import type { InjectionKey } from 'vue'

import type {
  SurveyLogicRule,
  SurveyQuestion,
  SurveySchema,
  SurveyStyleConfig
} from '@/api/survey/types'
import type { SurveyCheckItem } from '@/views/survey/components/schema'

import type { DetachedCarry, SurveyReference } from '../utils'

import { SurveyLogicActionEnum, SurveyLogicApplyToEnum } from '@/utils/constants'
import {
  createQuestion,
  createSchema,
  createSurveyKey,
  getQuestionMap,
  isFixedMatrixType
} from '@/views/survey/components/schema'

import {
  clearReferences,
  cloneQuestion,
  convertQuestion,
  countQuestions,
  getDetachedCarries,
  getMoveConflicts,
  getQuestionLabels,
  getQuestionNumbers,
  getRemovalReferences,
  getSubKeyReferences,
  getSubKeys,
  mapList,
  mergeDetachedReferences,
  patchObject,
  remapQuestions,
  removeDetachedItems,
  separateOptionKeys,
  syncFromSource
} from '../utils'
import { useCheck } from './use-check'
import { useDocumentHistory } from './use-history'

const SURVEY_MAX_QUESTIONS = 500 // 单卷题目与版式节点上限，子表单的子题也计入

export const QUESTION_DRAG_GROUP = 'survey-question' // 题型面板与画布共用的拖拽分组

/** 编辑中的问卷；整体不可变，修改时只替换变化的部分 */
export interface DesignerDocument {
  title: string // 问卷标题
  description: string // 问卷说明
  schema: SurveySchema // 问卷内容
}

/** 右侧面板 */
export type DesignerPanel = 'check' | 'logic' | 'question' | 'style'

/**
 * 确认清除受影响的引用
 *
 * @returns 用户是否同意清除并继续
 */
export type ImpactConfirm = (action: string, references: SurveyReference[]) => Promise<boolean>

/** 设计器的编辑状态与操作 */
export function useDesignerState(surveyId: number, confirmImpact: ImpactConfirm) {
  const message = useMessage()

  // ========== 文档与撤销 ==========

  const document = shallowRef<DesignerDocument>({
    title: '',
    description: '',
    schema: createSchema()
  })
  const savedDocument = shallowRef(document.value) // 与服务端一致的内容
  const history = useDocumentHistory(document)
  const dirty = computed(() => document.value !== savedDocument.value)
  const schema = computed(() => document.value.schema)
  const questions = computed(() => schema.value.questions)
  const logicRules = computed(() => schema.value.logicRules)
  const style = computed(() => schema.value.style)
  const questionMap = computed(() => getQuestionMap(schema.value))
  const numbers = computed(() => getQuestionNumbers(questions.value)) // 题目 Key → 题号
  const labels = computed(() => getQuestionLabels(questions.value)) // 题目 Key → 简称

  /**
   * 应用修改
   *
   * @param input 是否连续输入；连续输入合并为一步，其余操作单独成一步
   */
  function apply(next: DesignerDocument, input = false) {
    if (next === document.value) {
      return
    }
    if (input) {
      document.value = next
      history.commitLater()
      return
    }
    history.commit()
    document.value = next
    history.commit()
  }

  /** 载入服务端内容，清空撤销记录 */
  function load(value: DesignerDocument) {
    history.load(value)
    savedDocument.value = value
    selectedKey.value = undefined
  }

  /** 修改标题、说明 */
  function updateDocument(patch: Partial<Omit<DesignerDocument, 'schema'>>) {
    apply(patchObject<DesignerDocument>(document.value, patch), true)
  }

  /** 修改问卷内容 */
  function updateSchema(patch: Partial<SurveySchema>, input = false) {
    apply(patchObject(document.value, { schema: patchObject(schema.value, patch) }), input)
  }

  /** 修改外观 */
  function updateStyle(patch: Partial<SurveyStyleConfig>, input = false) {
    updateSchema({ style: patchObject(style.value, patch) }, input)
  }

  // ========== 选中与定位 ==========

  const selectedKey = ref<string>()
  const panel = ref<DesignerPanel>('question')
  const scrollRequest = shallowRef<{ key: string }>() // 需要滚动到可见区域的题目，每次请求都是新对象
  const ruleRequest = shallowRef<{ id: string }>() // 逻辑面板中需要定位并高亮的规则，每次请求都是新对象
  const selectedQuestion = computed(() => questionMap.value.get(selectedKey.value ?? ''))

  /** 选中题目 */
  function select(key: string | undefined, scroll = false) {
    selectedKey.value = key
    if (key) {
      panel.value = 'question'
    }
    if (key && scroll) {
      scrollRequest.value = { key }
    }
  }

  /** 定位逻辑规则 */
  function locateRule(id: string) {
    ruleRequest.value = { id }
    panel.value = 'logic'
  }

  // ========== 题目 ==========

  /** 获取插入位置：选中题之后，没有选中时追加到末尾 */
  function getInsertIndex(): number {
    const index = questions.value.findIndex((question) => question.key === selectedKey.value)
    return index < 0 ? questions.value.length : index + 1
  }

  /** 校验题目数量；已超出上限的旧问卷仍可修改和删减 */
  function validateCount(next: SurveyQuestion[]): boolean {
    const count = countQuestions(next)
    if (count <= SURVEY_MAX_QUESTIONS || count <= countQuestions(questions.value)) {
      return true
    }
    message.warning(`一份问卷最多包含 ${SURVEY_MAX_QUESTIONS} 个题目和版式，含子题`)
    return false
  }

  /** 插入已生成 Key 的题目 */
  function insert(items: SurveyQuestion[], rules: SurveyLogicRule[], index = getInsertIndex()) {
    if (items.length === 0) {
      return false
    }
    const next = [...questions.value]
    next.splice(index, 0, ...items)
    if (!validateCount(next)) {
      return false
    }
    updateSchema({
      questions: next,
      logicRules: rules.length > 0 ? [...logicRules.value, ...rules] : logicRules.value
    })
    select(items[0]?.key, true)
    return true
  }

  /** 添加题目 */
  function addQuestion(type: string, index?: number) {
    insert([createQuestion(type)], [], index)
  }

  /**
   * 批量插入外部题目，全部 Key 重新生成；作为一步，可整体撤销
   *
   * @param index 插入位置，缺省追加到末尾
   */
  function insertQuestions(
    items: SurveyQuestion[],
    rules: SurveyLogicRule[] = [],
    index = questions.value.length
  ) {
    const content = remapQuestions(items, rules)
    return insert(content.questions, content.logicRules, index)
  }

  /** 复制题目；不复制指向原题的逻辑 */
  function copyQuestion(key: string) {
    const index = questions.value.findIndex((question) => question.key === key)
    if (index >= 0) {
      insert([cloneQuestion(questions.value[index])], [], index + 1)
    }
  }

  /** 修改题目的标题、说明与必填；其它内容用 editQuestion */
  function updateQuestion(key: string, patch: Partial<SurveyQuestion>, input = false) {
    updateSchema(
      {
        questions: mapList(questions.value, (question) =>
          question.key === key ? patchObject(question, patch) : question
        )
      },
      input
    )
  }

  /** 确认删除失去来源的同步项；这些项留下会变成始终显示的固定项 */
  async function confirmDetached(items: DetachedCarry[]): Promise<boolean> {
    const names = items.map(({ questionKey, subKeys }) => {
      const target = questionMap.value.get(questionKey)
      const unit = target && isFixedMatrixType(target.type) ? '矩阵行' : '选项'
      return `${labels.value.get(questionKey)} 的 ${subKeys.length} 个${unit}`
    })
    try {
      await message.confirm(
        `${names.join('、')}会失去同步来源，留下后将始终显示，因此会一并删除。删除后可以撤销，确定继续吗？`
      )
    } catch {
      return false
    }
    return true
  }

  /**
   * 确认影响后应用修改；作为一步，可整体撤销
   *
   * @param next 已清除引用的内容
   * @param references 已清除的引用
   * @param detached 失去同步来源的项
   * @returns 是否已应用；确认期间内容又有变化时不应用，避免覆盖
   */
  async function commitChange(
    action: string,
    next: SurveySchema,
    references: SurveyReference[] = [],
    detached: DetachedCarry[] = getDetachedCarries(schema.value, next)
  ): Promise<boolean> {
    const base = schema.value
    const impacts = mergeDetachedReferences(references, detached, base, next)
    if (impacts.length > 0 && !(await confirmImpact(action, impacts))) {
      return false
    }
    if (detached.length > 0 && !(await confirmDetached(detached))) {
      return false
    }
    if (schema.value !== base) {
      message.warning('问卷内容已变化，请重新操作')
      return false
    }
    updateSchema(separateOptionKeys(removeDetachedItems(next, detached)))
    return true
  }

  /** 替换题目内容；减少的选项、行列等被引用或已同步到后面的题目时先确认 */
  async function replaceQuestion(next: SurveyQuestion): Promise<boolean> {
    const question = questionMap.value.get(next.key)
    if (!question) {
      return false
    }
    if (!validateCount(mapList(questions.value, (item) => (item.key === next.key ? next : item)))) {
      return false
    }
    const nextKeys = new Set(getSubKeys(next))
    const removedKeys = getSubKeys(question).filter((key) => !nextKeys.has(key))
    const references = getSubKeyReferences(schema.value, next.key, removedKeys)
    const cleared = clearReferences(schema.value, references, removedKeys)
    return commitChange(
      '删除',
      {
        ...cleared,
        questions: mapList(cleared.questions, (item) => (item.key === next.key ? next : item))
      },
      references
    )
  }

  /**
   * 提交属性面板与画布的编辑结果
   *
   * @param input 是否连续输入；连续输入只改文案与属性，不会减少子项
   * @returns 是否已应用，取消确认时为 false
   */
  async function editQuestion(next: SurveyQuestion, input = false): Promise<boolean> {
    if (!input) {
      return replaceQuestion(next)
    }
    const list = mapList(questions.value, (item) => (item.key === next.key ? next : item))
    updateSchema({ questions: list }, true)
    return true
  }

  /** 删除题目；撤销后选中的题目可能已不存在，忽略这些 Key */
  async function removeQuestions(questionKeys: string[]) {
    const keys = questionKeys.filter((key) => questionMap.value.has(key))
    if (keys.length === 0) {
      return
    }
    const references = getRemovalReferences(schema.value, keys)
    const index = questions.value.findIndex((question) => keys.includes(question.key))
    const cleared = clearReferences(schema.value, references)
    const rest = cleared.questions.filter((question) => !keys.includes(question.key))
    if (!(await commitChange('删除', { ...cleared, questions: rest }, references))) {
      return
    }
    select(rest[Math.min(index, rest.length - 1)]?.key)
  }

  /** 移动题目 */
  async function moveQuestion(key: string, index: number) {
    const from = questions.value.findIndex((question) => question.key === key)
    if (from < 0 || index < 0 || index >= questions.value.length || from === index) {
      return
    }
    const next = [...questions.value]
    next.splice(index, 0, ...next.splice(from, 1))
    const references = getMoveConflicts(schema.value, next, [key])
    const cleared = clearReferences({ ...schema.value, questions: next }, references)
    if (!(await commitChange('移动', cleared, references))) {
      return
    }
    select(key, true)
  }

  /** 切换题型；答案形状不同时，原题的引用按删除处理 */
  async function changeType(key: string, type: string) {
    const question = questionMap.value.get(key)
    if (!question || question.type === type) {
      return
    }
    const next = convertQuestion(question, type)
    if (next.key === key) {
      await replaceQuestion(next)
      return
    }
    const references = getRemovalReferences(schema.value, [key])
    const cleared = clearReferences(schema.value, references)
    const applied = await commitChange(
      '切换题型',
      {
        ...cleared,
        questions: mapList(cleared.questions, (item) => (item.key === key ? next : item))
      },
      references
    )
    if (applied) {
      select(next.key)
    }
  }

  // ========== 逻辑 ==========

  /** 新增或修改规则 */
  function saveRule(rule: SurveyLogicRule) {
    const exists = logicRules.value.some((item) => item.id === rule.id)
    const next = exists
      ? mapList(logicRules.value, (item) => (item.id === rule.id ? rule : item))
      : [...logicRules.value, rule]
    updateSchema(separateOptionKeys({ ...schema.value, logicRules: next }))
  }

  /**
   * 删除规则；选项关联解除后，目标题的选项改用自己的 Key
   *
   * @returns 是否已删除，取消确认时为 false
   */
  async function removeRule(id: string): Promise<boolean> {
    const next = logicRules.value.filter((rule) => rule.id !== id)
    return commitChange('删除', { ...schema.value, logicRules: next })
  }

  /** 移动规则；同一触发题的多条规则按顺序取第一条命中的 */
  function moveRules(next: SurveyLogicRule[]) {
    updateSchema({ logicRules: next })
  }

  /** 从源题同步选项或矩阵行，并建立选项关联；共用 Key 的题目必须有关联规则 */
  async function syncOptions(
    options: {
      sourceKey: string
      targetKey: string
      mode: string
      keepOthers: boolean
    },
    ruleId?: string
  ): Promise<boolean> {
    const { sourceKey, targetKey, mode, keepOthers } = options
    const source = questionMap.value.get(sourceKey)
    const target = questionMap.value.get(targetKey)
    if (!source || !target) {
      return false
    }
    const next = syncFromSource(source, target, keepOthers)
    const applyTo = isFixedMatrixType(target.type)
      ? SurveyLogicApplyToEnum.MATRIX_ROWS
      : SurveyLogicApplyToEnum.OPTIONS
    const nextKeys = new Set(getSubKeys(next))
    const removedKeys = getSubKeys(target).filter((key) => !nextKeys.has(key))
    const references = getSubKeyReferences(schema.value, targetKey, removedKeys)
    const cleared = clearReferences(schema.value, references, removedKeys)
    const isSameLink = (rule: SurveyLogicRule) =>
      rule.action === SurveyLogicActionEnum.SHOW_OPTIONS &&
      rule.sourceQuestionKey === sourceKey &&
      rule.targetQuestionKey === targetKey
    const current =
      cleared.logicRules.find((rule) => rule.id === ruleId) ?? cleared.logicRules.find(isSameLink)
    const rule: SurveyLogicRule = {
      id: current?.id ?? createSurveyKey('l_'),
      action: SurveyLogicActionEnum.SHOW_OPTIONS,
      sourceQuestionKey: sourceKey,
      targetQuestionKey: targetKey,
      mode,
      applyTo
    }
    // 相同源题与目标题只保留一条关联
    const rules = cleared.logicRules
      .filter((item) => item.id === rule.id || !isSameLink(item))
      .map((item) => (item.id === rule.id ? rule : item))
    if (!current) {
      rules.push(rule)
    }
    const nextSchema: SurveySchema = {
      ...cleared,
      questions: mapList(cleared.questions, (item) => (item.key === targetKey ? next : item)),
      logicRules: rules
    }
    // 目标题原有的项是否保留，用户已在弹窗中选择
    const detached = getDetachedCarries(schema.value, nextSchema, targetKey)
    return commitChange('同步选项', nextSchema, references, detached)
  }

  // ========== 问卷检查 ==========

  const { check, checkItems, checkStatus } = useCheck(surveyId, savedDocument, schema, dirty)
  const checkLevels = computed(() => {
    const result = new Map<string, SurveyCheckItem['level']>()
    for (const { questionKey, level } of checkItems.value) {
      if (questionKey && result.get(questionKey) !== 'ERROR') {
        result.set(questionKey, level)
      }
    }
    return result
  }) // 题目 Key → 最高的问题级别

  return {
    document,
    savedDocument,
    history,
    dirty,
    schema,
    questions,
    logicRules,
    style,
    questionMap,
    numbers,
    labels,
    selectedKey,
    selectedQuestion,
    panel,
    scrollRequest,
    ruleRequest,
    checkItems,
    checkLevels,
    checkStatus,
    check,
    apply,
    load,
    updateDocument,
    updateSchema,
    updateStyle,
    select,
    locateRule,
    addQuestion,
    getInsertIndex,
    insertQuestions,
    copyQuestion,
    updateQuestion,
    editQuestion,
    removeQuestions,
    moveQuestion,
    changeType,
    saveRule,
    removeRule,
    moveRules,
    syncOptions
  }
}

export type Designer = ReturnType<typeof useDesignerState>

export const DESIGNER_KEY: InjectionKey<Designer> = Symbol('survey-designer')

/** 获取设计器状态，仅用于设计器内部组件 */
export function useDesigner(): Designer {
  const designer = inject(DESIGNER_KEY)
  if (!designer) {
    throw new Error('只能在问卷设计器内使用')
  }
  return designer
}
