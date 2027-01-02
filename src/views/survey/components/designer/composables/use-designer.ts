import type { InjectionKey } from 'vue'

import type {
  SurveyI18nConfig,
  SurveyLogicRule,
  SurveyQuestion,
  SurveySchema,
  SurveyStyleConfig
} from '@/api/survey/types'
import type { SurveyCheckItem } from '@/views/survey/components/schema'

import type { DesignerPage, DetachedCarry, SurveyReference } from '../utils'

import {
  SurveyLogicActionEnum,
  SurveyLogicApplyToEnum,
  SurveyPaginationModeEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import {
  createQuestion,
  createSchema,
  createSurveyKey,
  getQuestionMap,
  isDynamicOption,
  isFixedMatrixType
} from '@/views/survey/components/schema'

import {
  applyRequired,
  buildDesignerPages,
  cleanDefaultValues,
  cleanFixedQuestionKeys,
  cleanOcrMappings,
  cleanTranslations,
  clearReferences,
  cloneQuestion,
  convertQuestion,
  countQuestions,
  getBrokenCarries,
  getDetachedCarries,
  getMoveConflicts,
  getQuestionLabels,
  getQuestionNumbers,
  getRemovalReferences,
  getSubKeyReferences,
  getSubKeys,
  isPageMovable,
  isSameOptionSource,
  mapList,
  mergeDetachedReferences,
  patchObject,
  remapQuestions,
  removeDetachedItems,
  renameTranslation,
  separateOptionKeys,
  swapPages,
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

/** 页内是否包含题目 */
function hasQuestion(page: DesignerPage, key?: string): boolean {
  return page.questions.some((question) => question.key === key)
}

/** 设计器的编辑状态与操作 */
export function useDesignerState(
  surveyId: number,
  confirmImpact: ImpactConfirm,
  isAnonymous: () => boolean
) {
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
  const i18n = computed(() => schema.value.i18n ?? undefined) // 多语言配置，没有设置时为空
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
    activePage.value = null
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

  /** 修改多语言配置；作为一步，可整体撤销 */
  function updateI18n(value?: SurveyI18nConfig) {
    updateSchema({ i18n: value })
  }

  // ========== 选中与定位 ==========

  const selectedKey = ref<string>()
  const panel = ref<DesignerPanel>('question')
  const scrollRequest = shallowRef<{ key: string }>() // 需要滚动到可见区域的题目，每次请求都是新对象
  const introRequest = shallowRef<object>() // 画布需要滚动到顶部的问卷标题，每次请求都是新对象
  const ruleRequest = shallowRef<{ id: string }>() // 逻辑面板中需要定位并高亮的规则，每次请求都是新对象
  const selectedQuestion = computed(() => questionMap.value.get(selectedKey.value ?? ''))

  /** 选中题目；只看某一页时，切换到题目所在的页 */
  function select(key: string | undefined, scroll = false) {
    selectedKey.value = key
    if (key) {
      panel.value = 'question'
      if (currentPage.value && !hasQuestion(currentPage.value, key)) {
        // 分页符不属于任何一页，回到全部
        activePage.value = pages.value.find((page) => hasQuestion(page, key))?.index ?? null
      }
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

  /** 定位问卷标题与说明；只看某一页时回到全部 */
  function locateIntro() {
    select(undefined)
    selectPage(null)
    introRequest.value = {}
  }

  // ========== 分页 ==========

  const activePage = ref<number | null>(null) // 画布只展示的页下标，null 为全部
  const pages = computed(() => buildDesignerPages(questions.value))
  const currentPage = computed(() =>
    activePage.value === null ? undefined : pages.value[activePage.value]
  )

  /** 切换画布展示的页；选中的题目不在该页时取消选中，避免误改看不见的题目 */
  function selectPage(pageIndex: number | null) {
    activePage.value = pageIndex
    if (
      currentPage.value &&
      selectedKey.value &&
      !hasQuestion(currentPage.value, selectedKey.value)
    ) {
      select(undefined)
    }
  }

  /** 题目增删、撤销或重做后，页数可能减少，选中的题目也可能移到其它页 */
  watch(pages, (value) => {
    if (activePage.value !== null) {
      selectPage(Math.min(activePage.value, value.length - 1))
    }
  })

  /** 在末尾新增一页；分页方式不是「按分页符」时一并切换，否则分页符不生效 */
  function addPage() {
    const next = [...questions.value, createQuestion(SurveyQuestionTypeEnum.PAGE_BREAK)]
    if (!validateCount(next)) {
      return
    }
    const switched = style.value.paginationMode !== SurveyPaginationModeEnum.PAGE
    updateSchema({
      questions: next,
      style: patchObject(style.value, { paginationMode: SurveyPaginationModeEnum.PAGE })
    })
    selectPage(pages.value.length - 1)
    if (switched) {
      message.info('已将分页方式切换为「按分页符」')
    }
  }

  /** 复制整页到其后；页内题目之间的逻辑一并复制，涉及其它页的逻辑不复制 */
  function copyPage(pageIndex: number) {
    const page = pages.value[pageIndex]
    if (!page?.questions.length) {
      return
    }
    const content = remapQuestions(page.questions, logicRules.value)
    const next = [...questions.value]
    next.splice(
      page.endIndex,
      0,
      createQuestion(SurveyQuestionTypeEnum.PAGE_BREAK),
      ...content.questions
    )
    if (!validateCount(next)) {
      return
    }
    // 源题在其它页的选项关联没有复制，同步自同一源题的题目不能再共用选项 Key
    updateSchema(
      separateOptionKeys({
        ...schema.value,
        questions: next,
        logicRules: [...logicRules.value, ...content.logicRules]
      })
    )
    activePage.value = pageIndex + 1
    select(content.questions[0].key, true)
  }

  /** 与上一页或下一页互换位置 */
  async function movePage(pageIndex: number, direction: -1 | 1) {
    if (!isPageMovable(pages.value, pageIndex, direction)) {
      return
    }
    const key = selectedKey.value
    const targetIndex = pageIndex + direction
    const next = swapPages(questions.value, pageIndex, targetIndex)
    // 两页之间的分页符与两页的先后都变了，按被移动处理，指向它的逻辑才会一并检查
    const movedKeys = pages.value[pageIndex].questions.map((question) => question.key)
    const breakKey = pages.value[Math.min(pageIndex, targetIndex)].breakKey
    if (breakKey) {
      movedKeys.push(breakKey)
    }
    const references = getMoveConflicts(schema.value, next, movedKeys)
    const cleared = clearReferences({ ...schema.value, questions: next }, references)
    if (!(await commitChange('移动', cleared, references))) {
      return
    }
    // 跟随移动后的页，并恢复页码变化时取消的选中
    activePage.value = targetIndex
    selectedKey.value = key
  }

  /** 删除整页及其分页符，至少保留 1 页 */
  async function removePage(pageIndex: number) {
    const page = pages.value[pageIndex]
    if (!page || pages.value.length < 2) {
      return
    }
    // 最后一页没有页尾的分页符，删除它与上一页之间的
    const breakKey = page.breakKey ?? pages.value[pageIndex - 1].breakKey
    const keys = [...page.questions.map((question) => question.key), breakKey]
    const references = getRemovalReferences(
      schema.value,
      keys.filter((key): key is string => !!key)
    )
    const cleared = clearReferences(schema.value, references)
    const rest = cleared.questions.filter((question) => !keys.includes(question.key))
    if (!(await commitChange('删除', { ...cleared, questions: rest }, references))) {
      return
    }
    selectPage(Math.min(pageIndex, pages.value.length - 1))
    message.success(`已删除第 ${pageIndex + 1} 页，可以按撤销恢复`)
  }

  // ========== 题目 ==========

  /** 获取末尾的插入位置；只看某一页时为该页末尾 */
  function getEndIndex(): number {
    return currentPage.value?.endIndex ?? questions.value.length
  }

  /** 获取插入位置：选中题之后，没有选中时追加到末尾 */
  function getInsertIndex(): number {
    const index = questions.value.findIndex((question) => question.key === selectedKey.value)
    return index < 0 ? getEndIndex() : index + 1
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
    // 来自其它问卷的题目，OCR 回填的目标题可能没有一同插入
    updateSchema(
      cleanOcrMappings({
        ...schema.value,
        questions: next,
        logicRules: rules.length > 0 ? [...logicRules.value, ...rules] : logicRules.value
      })
    )
    select(items[0]?.key, true)
    return true
  }

  /** 添加题目；只看某一页时，缺省添加到该页末尾 */
  function addQuestion(type: string, index = currentPage.value?.endIndex) {
    insert([createQuestion(type)], [], index)
  }

  /**
   * 批量插入外部题目，全部 Key 重新生成；作为一步，可整体撤销
   *
   * @param index 插入位置，缺省追加到末尾
   */
  function insertQuestions(
    items: SurveyQuestion[],
    rules?: SurveyLogicRule[] | null,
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

  /** 批量设置全部题目是否必填；作为一步，可整体撤销 */
  function setAllRequired(required: boolean) {
    const text = required ? '必填' : '非必填'
    const next = applyRequired(questions.value, required)
    if (next === questions.value) {
      message.info(`所有题目已是${text}`)
      return
    }
    updateSchema({ questions: next })
    message.success(`已将所有题目设为${text}`)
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
    const applied = cleanOcrMappings(cleanDefaultValues(base, removeDetachedItems(next, detached)))
    updateSchema(cleanTranslations(cleanFixedQuestionKeys(separateOptionKeys(applied))))
    return true
  }

  /** 替换题目内容；减少的选项、行列等被引用或已同步到后面的题目时先确认 */
  async function replaceQuestion(next: SurveyQuestion): Promise<boolean> {
    const question = questionMap.value.get(next.key)
    if (!question) {
      return false
    }
    const nextQuestions = mapList(questions.value, (item) => (item.key === next.key ? next : item))
    if (!validateCount(nextQuestions)) {
      return false
    }
    const nextKeys = new Set(getSubKeys(next))
    const removedKeys = getSubKeys(question).filter((key) => !nextKeys.has(key))
    const brokenCarries = isSameOptionSource(question, next)
      ? []
      : getBrokenCarries({ ...schema.value, questions: nextQuestions }, next.key)
    const references = [
      ...getSubKeyReferences(schema.value, next.key, removedKeys),
      ...brokenCarries
    ]
    const cleared = clearReferences(schema.value, references, removedKeys)
    return commitChange(
      isDynamicOption(question) || isDynamicOption(next) ? '更新选项' : '删除',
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
    const nextKey = rest[Math.min(index, getEndIndex() - 1)]?.key
    // 只看某一页且该页已删空时不选中，停留在当前页
    select(!currentPage.value || hasQuestion(currentPage.value, nextKey) ? nextKey : undefined)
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
    const cleared = renameTranslation(clearReferences(schema.value, references), key, next.key)
    const applied = await commitChange(
      '切换题型',
      {
        ...cleared,
        // 切换题型后仍为固定必出题
        style: patchObject(cleared.style, {
          fixedQuestionKeys: mapList(cleared.style.fixedQuestionKeys, (item) =>
            item === key ? next.key : item
          )
        }),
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
    const linkedSchema: SurveySchema = {
      ...cleared,
      questions: mapList(cleared.questions, (item) => (item.key === targetKey ? next : item)),
      logicRules: rules
    }
    // 目标题的选项来源改变后，与其它题目的选项关联可能失效
    const brokenCarries = getBrokenCarries(linkedSchema, targetKey)
    const nextSchema = clearReferences(linkedSchema, brokenCarries)
    // 目标题原有的项是否保留，用户已在弹窗中选择
    const detached = getDetachedCarries(schema.value, nextSchema, targetKey)
    return commitChange('同步选项', nextSchema, [...references, ...brokenCarries], detached)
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
    surveyId,
    anonymous: computed(isAnonymous),
    document,
    savedDocument,
    history,
    dirty,
    schema,
    questions,
    logicRules,
    style,
    i18n,
    questionMap,
    numbers,
    labels,
    selectedKey,
    selectedQuestion,
    activePage,
    pages,
    currentPage,
    panel,
    scrollRequest,
    introRequest,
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
    updateI18n,
    select,
    locateRule,
    locateIntro,
    selectPage,
    addPage,
    copyPage,
    movePage,
    removePage,
    addQuestion,
    getInsertIndex,
    insertQuestions,
    copyQuestion,
    updateQuestion,
    setAllRequired,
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
