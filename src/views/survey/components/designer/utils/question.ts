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
  asKeys,
  createDefaultStyle,
  createQuestion,
  createSurveyKey,
  createSurveyOption,
  getNestedKeys,
  getQuestionTypeMeta,
  isAnswerable,
  isChoiceType,
  isDynamicOption,
  isFixedMatrixType,
  SURVEY_BLANK_TYPES,
  SURVEY_CONVERTIBLE_CHOICE_TYPES,
  SURVEY_DATE_TYPES,
  SURVEY_DYNAMIC_OPTION_TYPES,
  SURVEY_FIXED_MATRIX_TYPES,
  SURVEY_GENERATED_TYPES,
  SURVEY_MATRIX_NUMBER_TYPES,
  SURVEY_MULTI_CHOICE_TYPES,
  SURVEY_NUMBER_TYPES,
  SURVEY_OCR_TYPES,
  SURVEY_OPTION_DESCRIPTION_TYPES,
  SURVEY_TEXT_TYPES
} from '../../schema'
import { QUESTION_PROP_FIELDS } from './prop-fields'
import { mapDefaultKeys, remapSchemaKeys } from './remap'

const LABEL_LENGTH = 24 // 题目简称的标题长度

const TEXT_KEPT_PROPS = ['placeholder', 'pattern', 'patternMessage', 'defaultValue'] // 文本类题型互相切换时沿用的属性，新题型不支持的除外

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

/** 改写题目中的全部文案，含选项、行列与子题；动态选项的文案来自外部，不改写 */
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
  const mapProp = (name: string) => {
    const value = question.props?.[name]
    return typeof value === 'string' ? mapText(value) : value
  }
  return patchObject(question, {
    title: mapText(question.title),
    description: mapText(question.description),
    options: isDynamicOption(question) ? question.options : mapList(question.options, mapOption),
    rows: mapList(question.rows, mapAxis),
    cols: mapList(question.cols, mapAxis),
    blanks: mapList(question.blanks, mapAxis),
    children: mapList(question.children, (child: SurveyQuestion) =>
      mapQuestionTexts(child, mapper)
    ),
    props:
      question.props &&
      patchObject(question.props, {
        content: mapProp('content'),
        template: mapProp('template'),
        lowText: mapProp('lowText'),
        highText: mapProp('highText')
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

/** 是否支持设置必填；公式、随机编号由系统产生，不需要填写 */
export function isRequiredSupported(type: string): boolean {
  return isAnswerable(type) && !SURVEY_GENERATED_TYPES.includes(type)
}

/** 批量设置必填，子表单的子题一并处理；全部未变化时返回原列表 */
export function applyRequired(questions: SurveyQuestion[], required: boolean): SurveyQuestion[]
export function applyRequired(
  questions: SurveyQuestion[] | undefined,
  required: boolean
): SurveyQuestion[] | undefined
export function applyRequired(
  questions: SurveyQuestion[] | undefined,
  required: boolean
): SurveyQuestion[] | undefined {
  return mapList(questions, (question) => {
    // 没有设置过必填的题目视为非必填，不产生多余的修改
    const changed = isRequiredSupported(question.type) && !!question.required !== required
    return patchObject(question, {
      required: changed ? required : question.required,
      children: applyRequired(question.children, required)
    })
  })
}

/** 获取题号：可答题从 1 开始连续编号 */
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
function getQuestionLabel(question: SurveyQuestion, number?: number): string {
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
  logicRules?: SurveyLogicRule[] | null
): Pick<SurveySchema, 'logicRules' | 'questions'> {
  const keys = new Set(questions.map((question) => question.key))
  const closed = (logicRules ?? []).filter((rule) =>
    getRuleQuestionKeys(rule).every((key) => keys.has(key))
  )
  return remapSchemaKeys({ questions, logicRules: closed, style: createDefaultStyle() })
}

/** 统计题目与版式节点的数量，子表单的子题也计入 */
export function countQuestions(questions: SurveyQuestion[]): number {
  return questions.reduce((count, question) => count + 1 + (question.children?.length ?? 0), 0)
}

/** 去掉固定必出题中已删除的题目 */
export function cleanFixedQuestionKeys(schema: SurveySchema): SurveySchema {
  const { fixedQuestionKeys } = schema.style
  const keys = new Set(schema.questions.map((question) => question.key))
  const rest = fixedQuestionKeys?.filter((key) => keys.has(key))
  return rest?.length === fixedQuestionKeys?.length
    ? schema
    : { ...schema, style: patchObject(schema.style, { fixedQuestionKeys: rest }) }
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
  const getAxisKeys = (axes?: SurveyAxis[]) =>
    (axes ?? []).flatMap((axis) => [axis.key, ...getNestedKeys(axis.options)])
  return [
    ...getNestedKeys(question.options),
    ...getAxisKeys(question.rows),
    ...getAxisKeys(question.cols),
    ...getAxisKeys(question.blanks),
    ...(question.children ?? []).flatMap((child) => [child.key, ...getNestedKeys(child.options)])
  ]
}

/** 复制题目，选项、行列等子 Key 全部重新生成 */
export function cloneQuestion(question: SurveyQuestion): SurveyQuestion {
  return remapQuestions([question]).questions[0]
}

const SAME_SHAPE_GROUPS = [
  SURVEY_TEXT_TYPES,
  SURVEY_NUMBER_TYPES,
  SURVEY_CONVERTIBLE_CHOICE_TYPES,
  SURVEY_BLANK_TYPES,
  SURVEY_MATRIX_NUMBER_TYPES
] // 组内答案形状相同，切换后沿用原 Key

const CONVERTIBLE_GROUPS: string[][] = [
  [...SURVEY_TEXT_TYPES, ...SURVEY_NUMBER_TYPES],
  [
    ...SURVEY_CONVERTIBLE_CHOICE_TYPES,
    SurveyQuestionTypeEnum.SORT,
    SurveyQuestionTypeEnum.PROPORTION
  ],
  SURVEY_BLANK_TYPES,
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

/** 重新生成选项及其全部下级的 Key */
function renewOptionKeys(options: SurveyOption[]): SurveyOption[]
function renewOptionKeys(options?: SurveyOption[]): SurveyOption[] | undefined
function renewOptionKeys(options?: SurveyOption[]): SurveyOption[] | undefined {
  return mapList(options, (option) =>
    patchObject(option, {
      key: createSurveyKey('o_'),
      children: renewOptionKeys(option.children)
    })
  )
}

/** 转为静态选项：保留当前选项的文案，Key 重新生成；没有选项时使用题型的默认选项 */
export function toStaticQuestion(question: SurveyQuestion): SurveyQuestion {
  const options = question.options?.length
    ? renewOptionKeys(question.options)
    : createQuestion(question.type).options
  const { props } = question
  // 默认值改用对应选项的新 Key
  const mapKey = (key: string) => {
    const index = (question.options ?? []).findIndex((option) => option.key === key)
    return options?.[index]?.key
  }
  return patchObject(question, {
    optionSource: undefined,
    optionDictType: undefined,
    optionHttp: undefined,
    options,
    props: props && patchObject(props, { defaultValue: mapDefaultKeys(props.defaultValue, mapKey) })
  })
}

/** 切换单选、多选时，转换默认值的形态；多选转单选只保留第一项 */
function convertDefaultKeys(value: unknown, type: string): string | string[] | undefined {
  const keys = asKeys(Array.isArray(value) ? value : [value])
  if (keys.length === 0) {
    return undefined
  }
  return SURVEY_MULTI_CHOICE_TYPES.includes(type) ? keys : keys[0]
}

/** 清除题型不支持的选项设置 */
function cleanOption(option: SurveyOption, type: string): SurveyOption {
  const hasImage =
    type === SurveyQuestionTypeEnum.IMAGE_RADIO || type === SurveyQuestionTypeEnum.IMAGE_CHECKBOX
  return patchObject(option, {
    other: SURVEY_CONVERTIBLE_CHOICE_TYPES.includes(type) ? option.other : undefined,
    exclusive: SURVEY_MULTI_CHOICE_TYPES.includes(type) ? option.exclusive : undefined,
    image: hasImage ? option.image : undefined,
    description: SURVEY_OPTION_DESCRIPTION_TYPES.includes(type) ? option.description : undefined
  })
}

/**
 * 切换题型，保留标题、说明、必填与能沿用的选项、行列和属性
 *
 * 答案形状不同时，题目与选项使用新 Key，原题的引用按删除题目处理
 */
export function convertQuestion(question: SurveyQuestion, type: string): SurveyQuestion {
  const base = createQuestion(type)
  const result: SurveyQuestion = {
    ...base,
    title: question.title,
    required: question.required ?? base.required
  }
  if (question.statEnabled === false) {
    result.statEnabled = false
  }
  if (question.description) {
    result.description = question.description
  }
  const sameShape = isSameAnswerShape(question.type, type)
  if (sameShape) {
    result.key = question.key
  }
  const dynamic = isDynamicOption(question)
  if (dynamic && SURVEY_DYNAMIC_OPTION_TYPES.includes(type)) {
    Object.assign(result, pickOptionSource(question))
  } else if (base.options && question.options?.length) {
    const options = mapList(question.options, (option) => cleanOption(option, type))
    // 新题型不支持动态选项时转为静态选项，不能沿用外部的 Key
    result.options = sameShape && !dynamic ? options : renewOptionKeys(options)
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
        ? question.cols.map((col) =>
            patchObject(col, {
              type: col.type ?? SurveyCellTypeEnum.TEXT,
              options: sameShape ? col.options : renewOptionKeys(col.options)
            })
          )
        : question.cols.map(({ type: _type, options: _options, ...col }) => col)
  }
  if (type === SurveyQuestionTypeEnum.HORZ_BLANK) {
    // 名称中的连续下划线会被当作空位，使空位数与填空项不一致
    const names = (result.blanks ?? []).map((blank) =>
      toPlainText(blank.label).replace(/_{3,}/g, '')
    )
    result.props = { template: names.map((name) => `${name} ___`).join('，') }
  }
  // 选择数、排列方式等新题型支持的同名属性沿用，其余用新题型的默认值
  const names = (QUESTION_PROP_FIELDS[type] ?? []).map((field) => field.name)
  if (question.props && isChoiceType(question.type) && isChoiceType(type)) {
    const kept = Object.fromEntries(
      Object.entries(question.props).filter(([name]) => names.includes(name))
    )
    result.props = patchObject(kept, { defaultValue: convertDefaultKeys(kept.defaultValue, type) })
  } else if (SURVEY_TEXT_TYPES.includes(question.type) && SURVEY_TEXT_TYPES.includes(type)) {
    const kept = Object.entries(question.props ?? {}).filter(
      ([name, value]) => value && TEXT_KEPT_PROPS.includes(name) && names.includes(name)
    )
    if (question.props?.ocr && SURVEY_OCR_TYPES.includes(type)) {
      kept.push(['ocr', question.props.ocr])
    }
    result.props = kept.length > 0 ? Object.fromEntries(kept) : undefined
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

/** 获取选项来源与当前选项 */
function pickOptionSource(
  question: SurveyQuestion
): Pick<SurveyQuestion, 'optionDictType' | 'optionHttp' | 'options' | 'optionSource'> {
  const { optionDictType, optionHttp, options, optionSource } = question
  return {
    optionSource,
    optionDictType,
    optionHttp,
    options: options ?? []
  }
}

/**
 * 选择「从源题同步」后的目标题：源题选项共用 Key，已有的同 Key 项不覆盖，其它项作为固定项保留
 *
 * 任一方是动态选项时不能逐项合并，目标题改用与源题相同的选项来源
 */
export function syncFromSource(
  source: SurveyQuestion,
  target: SurveyQuestion,
  keepOthers: boolean
): SurveyQuestion {
  if (isDynamicOption(source)) {
    return patchObject(target, pickOptionSource(source))
  }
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
  if (isDynamicOption(target)) {
    return patchObject(target, {
      optionSource: undefined,
      optionDictType: undefined,
      optionHttp: undefined,
      options
    })
  }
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
    const indent = line.slice(0, line.search(/\S/)).replace(/\t/g, '  ').length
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
    // 先挂上下级列表，解析结束后由 pruneChildren 去掉空数组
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
