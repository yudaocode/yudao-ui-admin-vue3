import type {
  SurveyAxis,
  SurveyLogicRule,
  SurveyOption,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/types'

import { escapeHtml, toPlainText, truncateText } from '@/utils'
import { SurveyCellTypeEnum, SurveyQuestionTypeEnum } from '@/utils/constants'

import {
  createDefaultStyle,
  createQuestion,
  createSurveyKey,
  createSurveyOption,
  getQuestionTypeMeta,
  isAnswerable,
  isChoiceType,
  isFixedMatrixType,
  SURVEY_CARRY_SOURCE_TYPES,
  SURVEY_DATE_TYPES,
  SURVEY_FIXED_MATRIX_TYPES,
  SURVEY_MATRIX_NUMBER_TYPES,
  SURVEY_MULTI_CHOICE_TYPES,
  SURVEY_NUMBER_TYPES,
  SURVEY_TEXT_TYPES
} from '../../schema'
import { remapSchemaKeys } from './remap'

const LABEL_LENGTH = 24 // 题目简称的标题长度

/** 逐项改写列表；全部未变化时返回原列表，保持引用不变 */
export function mapList<T>(list: T[], mapper: (item: T) => T): T[]
export function mapList<T>(list: T[] | undefined, mapper: (item: T) => T): T[] | undefined
export function mapList<T>(list: T[] | undefined, mapper: (item: T) => T): T[] | undefined {
  if (!list) {
    return list
  }
  let changed = false
  const result = list.map((item) => {
    const next = mapper(item)
    changed ||= next !== item
    return next
  })
  return changed ? result : list
}

/** 合并部分字段；值为 undefined 的字段移除，全部未变化时返回原对象 */
export function patchObject<T extends object>(target: T, patch: Partial<T>): T {
  const keys = Object.keys(patch) as (keyof T)[]
  if (keys.every((key) => target[key] === patch[key])) {
    return target
  }
  const result = { ...target, ...patch }
  for (const key of keys) {
    if (result[key] === undefined) {
      delete result[key]
    }
  }
  return result
}

/** 改写题目中的全部文案，含选项、行列与子题 */
export function mapQuestionTexts(
  question: SurveyQuestion,
  mapper: (text: string) => string
): SurveyQuestion {
  const mapText = <T extends string | undefined>(text: T): T => (text ? mapper(text) : text) as T
  const mapOption = (option: SurveyOption): SurveyOption =>
    patchObject(option, {
      label: mapText(option.label),
      children: mapList(option.children, mapOption)
    })
  const mapAxis = (axis: SurveyAxis): SurveyAxis =>
    patchObject(axis, {
      label: mapText(axis.label),
      options: mapList(axis.options, mapOption)
    })
  const { content, template } = question.props ?? {}
  return patchObject(question, {
    title: mapText(question.title),
    description: mapText(question.description),
    options: mapList(question.options, mapOption),
    rows: mapList(question.rows, mapAxis),
    cols: mapList(question.cols, mapAxis),
    blanks: mapList(question.blanks, mapAxis),
    children: mapList(question.children, (child: SurveyQuestion) =>
      mapQuestionTexts(child, mapper)
    ),
    props:
      question.props &&
      patchObject(question.props, {
        content: typeof content === 'string' ? mapText(content) : content,
        template: typeof template === 'string' ? mapText(template) : template
      })
  })
}

/** 纯文本转为可存入题干、选项的 HTML；引号与 Piping 引用保持原样，便于再次编辑 */
export function toRichText(text: string): string {
  return escapeHtml(text)
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\n/g, '<br />')
}

/** 是否带有排版；带排版的文案只能用富文本编辑，避免就地编辑丢失格式 */
export function isRichText(html?: string): boolean {
  return /<[a-zA-Z][^>]*>/.test(html ?? '')
}

/** 获取题号：可答题从 1 开始连续编号，与填报页一致 */
export function getQuestionNumbers(questions: SurveyQuestion[]): Map<string, number> {
  const result = new Map<string, number>()
  for (const question of questions) {
    if (isAnswerable(question.type)) {
      result.set(question.key, result.size + 1)
    }
  }
  return result
}

/** 获取题目简称：题号加截断的标题；版式节点用题型名称 */
export function getQuestionLabel(question: SurveyQuestion, number?: number): string {
  const name = getQuestionTypeMeta(question.type)?.name ?? question.type
  const title = toPlainText(question.title) || name
  return number ? `${number}. ${truncateText(title, LABEL_LENGTH)}` : `「${name}」`
}

/** 获取题目 Key → 简称 */
export function getQuestionLabels(questions: SurveyQuestion[]): Map<string, string> {
  const numbers = getQuestionNumbers(questions)
  return new Map(
    questions.map((question) => [
      question.key,
      getQuestionLabel(question, numbers.get(question.key))
    ])
  )
}

/** 重新生成一组题目的全部 Key；只保留组内自闭合的逻辑 */
export function remapQuestions(
  questions: SurveyQuestion[],
  logicRules: SurveyLogicRule[] = []
): Pick<SurveySchema, 'logicRules' | 'questions'> {
  const keys = new Set(questions.map((question) => question.key))
  const closed = logicRules.filter((rule) =>
    getRuleQuestionKeys(rule).every((key) => keys.has(key))
  )
  return remapSchemaKeys({ questions, logicRules: closed, style: createDefaultStyle() })
}

/** 统计题目与版式节点的数量，子表单的子题也计入 */
export function countQuestions(questions: SurveyQuestion[]): number {
  return questions.reduce((count, question) => count + 1 + (question.children?.length ?? 0), 0)
}

/** 获取规则涉及的全部题目 Key */
export function getRuleQuestionKeys(rule: SurveyLogicRule): string[] {
  const keys = [
    ...(rule.conditions ?? []).map((condition) => condition.questionKey),
    ...(rule.targets ?? []),
    rule.anchor,
    rule.sourceQuestionKey,
    rule.targetQuestionKey
  ]
  return [...new Set(keys.filter((key): key is string => !!key))]
}

/** 获取题目内部的全部子 Key：选项、行、列、填空项与子题 */
export function getSubKeys(question: SurveyQuestion): string[] {
  const getOptionKeys = (options?: SurveyOption[]): string[] =>
    (options ?? []).flatMap((option) => [option.key, ...getOptionKeys(option.children)])
  const getAxisKeys = (axes?: SurveyAxis[]) =>
    (axes ?? []).flatMap((axis) => [axis.key, ...getOptionKeys(axis.options)])
  return [
    ...getOptionKeys(question.options),
    ...getAxisKeys(question.rows),
    ...getAxisKeys(question.cols),
    ...getAxisKeys(question.blanks),
    ...(question.children ?? []).flatMap((child) => [child.key, ...getOptionKeys(child.options)])
  ]
}

/** 复制题目，选项、行列等子 Key 全部重新生成 */
export function cloneQuestion(question: SurveyQuestion): SurveyQuestion {
  return remapQuestions([question]).questions[0]
}

const CHOICE_TYPES = SURVEY_CARRY_SOURCE_TYPES // 判断题的选项固定，不参与切换
const BLANK_TYPES: string[] = [
  SurveyQuestionTypeEnum.MULTI_BLANK,
  SurveyQuestionTypeEnum.HORZ_BLANK
]

const SAME_SHAPE_GROUPS = [
  SURVEY_TEXT_TYPES,
  SURVEY_NUMBER_TYPES,
  CHOICE_TYPES,
  BLANK_TYPES,
  SURVEY_MATRIX_NUMBER_TYPES
] // 组内答案形状相同，切换后沿用原 Key

const CONVERTIBLE_GROUPS: string[][] = [
  [...SURVEY_TEXT_TYPES, ...SURVEY_NUMBER_TYPES],
  [...CHOICE_TYPES, SurveyQuestionTypeEnum.SORT, SurveyQuestionTypeEnum.PROPORTION],
  BLANK_TYPES,
  SURVEY_DATE_TYPES,
  SURVEY_FIXED_MATRIX_TYPES
] // 组内题型内容可以互相沿用

/** 获取可以切换的题型，不含自身 */
export function getConvertibleTypes(type: string): string[] {
  const group = CONVERTIBLE_GROUPS.find((types) => types.includes(type)) ?? []
  return group.filter((item) => item !== type)
}

/** 两种题型的答案形状是否相同 */
function isSameAnswerShape(a: string, b: string): boolean {
  return a === b || SAME_SHAPE_GROUPS.some((types) => types.includes(a) && types.includes(b))
}

/**
 * 切换题型，保留标题、说明、必填与能沿用的选项、行列和属性
 *
 * 答案形状不同时使用新 Key，原题的引用按删除题目处理
 */
export function convertQuestion(question: SurveyQuestion, type: string): SurveyQuestion {
  const base = createQuestion(type)
  const result: SurveyQuestion = {
    ...base,
    title: question.title,
    required: question.required ?? base.required
  }
  if (question.description) {
    result.description = question.description
  }
  if (isSameAnswerShape(question.type, type)) {
    result.key = question.key
  }
  if (base.options && question.options?.length) {
    result.options = question.options
  }
  if (base.rows && question.rows?.length) {
    result.rows = question.rows
  }
  if (base.blanks && question.blanks?.length) {
    result.blanks = question.blanks
  }
  if (base.cols && question.cols?.length) {
    // 只有组合矩阵的列有自己的类型与选项
    result.cols =
      type === SurveyQuestionTypeEnum.MATRIX_MIXED
        ? question.cols.map((col) => ({ ...col, type: col.type ?? SurveyCellTypeEnum.TEXT }))
        : question.cols.map(({ type: _type, options: _options, ...col }) => col)
  }
  if (type === SurveyQuestionTypeEnum.HORZ_BLANK) {
    result.props = {
      template: result.blanks!.map((blank) => `${toPlainText(blank.label)} ___`).join('，')
    }
  }
  // 选择数、排列方式等同名属性沿用，其余用新题型的默认值
  const keptProps = isChoiceType(question.type) && isChoiceType(type) ? question.props : undefined
  if (keptProps) {
    const { minSelect, maxSelect, ...others } = keptProps
    const multiple = SURVEY_MULTI_CHOICE_TYPES.includes(type)
    result.props = multiple ? { ...others, minSelect, maxSelect } : others
  } else if (SURVEY_TEXT_TYPES.includes(question.type) && SURVEY_TEXT_TYPES.includes(type)) {
    const { placeholder } = question.props ?? {}
    result.props = placeholder ? { placeholder } : undefined
  }
  return patchObject(result, { props: result.props })
}

/** 合并同步项：Key 相同的沿用目标题已有的项，源题新增的项接在已同步的项之后 */
function mergeSyncedItems<T extends { key: string }>(
  current: T[],
  synced: T[],
  keepOthers: boolean
): T[] {
  const currentKeys = new Set(current.map((item) => item.key))
  const syncedKeys = new Set(synced.map((item) => item.key))
  const kept = keepOthers ? current : current.filter((item) => syncedKeys.has(item.key))
  const added = synced.filter((item) => !currentKeys.has(item.key))
  if (added.length === 0 && kept.length === current.length) {
    return current
  }
  const position = kept.reduce(
    (last, item, index) => (syncedKeys.has(item.key) ? index + 1 : last),
    0
  )
  return [...kept.slice(0, position), ...added, ...kept.slice(position)]
}

/** 选择「从源题同步」后的目标题：源题选项共用 Key，已有的同 Key 项不覆盖，其它项作为固定项保留 */
export function syncFromSource(
  source: SurveyQuestion,
  target: SurveyQuestion,
  keepOthers: boolean
): SurveyQuestion {
  const sourceOptions = source.options ?? []
  if (isFixedMatrixType(target.type)) {
    const rows = sourceOptions.map(({ key, label }) => ({ key, label }))
    return patchObject(target, {
      rows: mergeSyncedItems<SurveyAxis>(target.rows ?? [], rows, keepOthers)
    })
  }
  const options = sourceOptions.map(({ key, label, image }) =>
    image ? { key, label, image } : { key, label }
  )
  return patchObject(target, {
    options: mergeSyncedItems<SurveyOption>(target.options ?? [], options, keepOthers)
  })
}

/** 按行更新选项：文案相同的沿用原选项，其余按行号沿用 Key 或新建；空行忽略 */
export function applyOptionLines(options: SurveyOption[], text: string): SurveyOption[] {
  const labels = parseLines(text)
  const rest = [...options]
  /** 取出文案相同的原选项 */
  const takeSame = (label: string) => {
    const index = rest.findIndex((option) => toPlainText(option.label) === label)
    return index < 0 ? undefined : rest.splice(index, 1)[0]
  }
  const matched = labels.map(takeSame)
  return labels.map((label, index) => {
    if (matched[index]) {
      return matched[index]
    }
    // 只改了文案的行位置不变，沿用 Key 可以保留逻辑与名额
    const position = rest.indexOf(options[index])
    if (position >= 0) {
      return {
        ...rest.splice(position, 1)[0],
        label: toRichText(label)
      }
    }
    return createSurveyOption(toRichText(label))
  })
}

/** 按行更新行、列或填空项，规则与选项相同 */
export function applyAxisLines(
  axes: SurveyAxis[],
  text: string,
  createAxis: (label: string) => SurveyAxis
): SurveyAxis[] {
  const keys = new Set(axes.map((axis) => axis.key))
  const options = applyOptionLines(axes as SurveyOption[], text)
  return options.map((option) =>
    keys.has(option.key) ? (option as SurveyAxis) : createAxis(option.label)
  )
}

/** 拆分为去首尾空白的非空行 */
export function parseLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => !!line)
}

/** 级联选项转为缩进文本，每级两个空格 */
export function stringifyCascader(options: SurveyOption[] | undefined, depth = 0): string {
  return (options ?? [])
    .map((option) => {
      const line = '  '.repeat(depth) + toPlainText(option.label)
      return option.children?.length
        ? `${line}\n${stringifyCascader(option.children, depth + 1)}`
        : line
    })
    .join('\n')
}

/**
 * 解析级联缩进文本，两个空格或一个制表符为一级；同级同名的沿用原选项的 Key
 *
 * @param maxDepth 最大层数，超出的按最后一层处理
 */
export function parseCascader(
  text: string,
  previous: SurveyOption[] | undefined,
  maxDepth: number
): SurveyOption[] {
  const root: SurveyOption[] = []
  const levels: { list: SurveyOption[]; previous?: SurveyOption[] }[] = [{ list: root, previous }]
  const usedKeys = new Set<string>() // 同级重名时，只有第一个沿用原 Key
  for (const line of text.split(/\r?\n/)) {
    const label = line.trim()
    if (!label) {
      continue
    }
    const indent = /^\s*/.exec(line)![0].replace(/\t/g, '  ').length
    const depth = Math.min(Math.floor(indent / 2), levels.length - 1, maxDepth - 1)
    const level = levels[depth]
    const same = level.previous?.find(
      (option) => toPlainText(option.label) === label && !usedKeys.has(option.key)
    )
    const option: SurveyOption = same
      ? { key: same.key, label: same.label }
      : { key: createSurveyKey('o_'), label: toRichText(label) }
    usedKeys.add(option.key)
    level.list.push(option)
    const children: SurveyOption[] = []
    levels.length = depth + 1
    levels.push({ list: children, previous: same?.children })
    // 有下级时才挂上 children，叶子节点不留空数组
    option.children = children
  }
  return pruneChildren(root)
}

/** 去掉空的下级列表 */
function pruneChildren(options: SurveyOption[]): SurveyOption[] {
  return options.map(({ children, ...option }) =>
    children?.length ? { ...option, children: pruneChildren(children) } : option
  )
}
