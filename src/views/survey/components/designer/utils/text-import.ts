import type { SurveyAxis, SurveyOption, SurveyQuestion } from '@/api/survey/types'

import { getDecimalPlaces, toPlainText } from '@/utils'
import { SurveyCellTypeEnum, SurveyQuestionTypeEnum } from '@/utils/constants'

import {
  createQuestion,
  createSurveyAxis,
  createSurveyKey,
  createSurveyOption,
  isChoiceType,
  isFixedMatrixType,
  isStorableNumber,
  SURVEY_MAX_CASCADER_DEPTH,
  SURVEY_MULTI_CHOICE_TYPES,
  SURVEY_NUMBER_MAX_SCALE,
  SURVEY_QUESTION_TYPES
} from '../../schema'
import { isRequiredSupported, patchObject, toRichText } from './question'

const TEXT_IMPORT_MAX_QUESTIONS = 200 // 单次导入的题目上限

export const TEXT_IMPORT_MAX_LENGTH = 50000 // 单次导入的字数上限

export const TEXT_IMPORT_EXAMPLE = `1. 您的性别 [单选] *
A. 男
B. 女
C. 其他（可填写）

2. 您从哪些渠道了解到我们？[多选]
说明：可以选择多项
A. 朋友推荐
B. 搜索引擎
C. 以上都不是（互斥）

[分页]

3. 请对以下服务评分 [矩阵量表]
行：响应速度 | 服务态度
范围：1-5

4. 您的其他建议 [多行文本]`

/** 导入时无法识别的内容 */
export interface TextImportError {
  line: number // 行号，从 1 开始
  message: string // 原因
}

/** 文本导入结果 */
export interface TextImportResult {
  questions: SurveyQuestion[] // 识别出的题目
  errors: TextImportError[] // 需要用户确认的问题
}

/** 一道题的原始文本 */
interface QuestionBlock {
  line: number // 标题所在行号
  title: string // 去掉题号的标题
  lines: { line: number; text: string }[] // 标题之后的非空行
}

const TYPE_ALIASES: Record<string, string> = {
  单选题: SurveyQuestionTypeEnum.RADIO,
  多选题: SurveyQuestionTypeEnum.CHECKBOX,
  判断题: SurveyQuestionTypeEnum.BOOLEAN,
  下拉: SurveyQuestionTypeEnum.SELECT_RADIO,
  下拉题: SurveyQuestionTypeEnum.SELECT_RADIO,
  填空: SurveyQuestionTypeEnum.INPUT_TEXT,
  填空题: SurveyQuestionTypeEnum.INPUT_TEXT,
  单行: SurveyQuestionTypeEnum.INPUT_TEXT,
  文本: SurveyQuestionTypeEnum.INPUT_TEXT,
  问答题: SurveyQuestionTypeEnum.INPUT_TEXTAREA,
  简答题: SurveyQuestionTypeEnum.INPUT_TEXTAREA,
  多行: SurveyQuestionTypeEnum.INPUT_TEXTAREA,
  数字题: SurveyQuestionTypeEnum.INPUT_NUMBER,
  手机: SurveyQuestionTypeEnum.INPUT_MOBILE,
  手机号码: SurveyQuestionTypeEnum.INPUT_MOBILE,
  邮件: SurveyQuestionTypeEnum.INPUT_EMAIL,
  身份证号: SurveyQuestionTypeEnum.INPUT_ID_CARD,
  评分: SurveyQuestionTypeEnum.RATE,
  评分题: SurveyQuestionTypeEnum.RATE,
  星级: SurveyQuestionTypeEnum.RATE,
  量表题: SurveyQuestionTypeEnum.SCALE,
  NPS题: SurveyQuestionTypeEnum.NPS,
  排序题: SurveyQuestionTypeEnum.SORT,
  比重题: SurveyQuestionTypeEnum.PROPORTION,
  日期题: SurveyQuestionTypeEnum.DATE,
  时间题: SurveyQuestionTypeEnum.TIME,
  日期范围: SurveyQuestionTypeEnum.DATE_RANGE,
  级联题: SurveyQuestionTypeEnum.CASCADER,
  地址: SurveyQuestionTypeEnum.ADDRESS,
  上传: SurveyQuestionTypeEnum.UPLOAD,
  文件: SurveyQuestionTypeEnum.UPLOAD,
  签名: SurveyQuestionTypeEnum.SIGNATURE,
  定位: SurveyQuestionTypeEnum.LOCATION,
  预约: SurveyQuestionTypeEnum.BOOKING,
  说明: SurveyQuestionTypeEnum.DESCRIPTION,
  段落说明: SurveyQuestionTypeEnum.DESCRIPTION,
  分页: SurveyQuestionTypeEnum.PAGE_BREAK
}

const TYPE_NAMES = new Map<string, string>([
  ...SURVEY_QUESTION_TYPES.map((meta) => [meta.name, meta.type] as const),
  ...Object.entries(TYPE_ALIASES)
])

const UNSUPPORTED_TYPES: string[] = [
  SurveyQuestionTypeEnum.IMAGE_HOTSPOT,
  SurveyQuestionTypeEnum.CAROUSEL,
  SurveyQuestionTypeEnum.FORMULA,
  SurveyQuestionTypeEnum.MATRIX_AUTO,
  SurveyQuestionTypeEnum.SUBFORM
] // 结构无法用文本表达的题型
const RANGE_TYPES: string[] = [
  SurveyQuestionTypeEnum.INPUT_NUMBER,
  SurveyQuestionTypeEnum.MATRIX_NUMBER,
  SurveyQuestionTypeEnum.MATRIX_SCALE,
  SurveyQuestionTypeEnum.MATRIX_SLIDER,
  SurveyQuestionTypeEnum.SCALE,
  SurveyQuestionTypeEnum.SLIDER
] // 可以设置取值范围的题型
const PRECISION_TYPES: string[] = [
  SurveyQuestionTypeEnum.INPUT_NUMBER,
  SurveyQuestionTypeEnum.MATRIX_NUMBER
] // 可以设置小数位数的题型
const STAR_TYPES: string[] = [SurveyQuestionTypeEnum.MATRIX_RATE, SurveyQuestionTypeEnum.RATE] // 范围只取最大值作为星数的题型
const SCALE_TYPES: string[] = [SurveyQuestionTypeEnum.MATRIX_SCALE, SurveyQuestionTypeEnum.SCALE]
const MAX_STARS = 10 // 星数上限
const MAX_SCALE = 20 // 量表最大值上限

const TITLE_PATTERN = /^(?:Q\s*)?\d{1,3}\s*[.、．](?!\d)\s*(.+)$/i // 1. / 1、 / Q1.
const OPTION_PATTERN = /^(?:[A-Za-z]\s*[.、．)）:：]|[（(]?\d{1,2}[)）]|[①-⑳]|[-*•●○□☐])\s*(.+)$/
const TAG_PATTERN = /[[【（(]([^[\]【】（）()]+)[\]】）)]/g
const FIELD_PATTERN = /^(说明|行|列|范围|单位|提示|句子)\s*[:：]\s*(.+)$/
const PAGE_PATTERN = /^(?:[[【]\s*分页符?\s*[\]】]|[-=]{3,}\s*分页符?\s*[-=]{3,})$/
const REQUIRED_TAGS = ['必填', '必答']
const OTHER_PATTERN = /(?:[[【（(]\s*(?:可填写|填空|请填写|请注明)\s*[\]】）)]|(?<!_)_{3,})$/
const EXCLUSIVE_PATTERN = /[[【（(]\s*(?:互斥|排他)\s*[\]】）)]$/

/** 是否为以 [说明] 开头或结尾的段落；选项文案中的「（说明）」不算 */
function isDescriptionLine(content: string): boolean {
  return (
    /^[[【]|[\]】]$/.test(content) &&
    !OPTION_PATTERN.test(content) &&
    parseTitle(content).type === SurveyQuestionTypeEnum.DESCRIPTION
  )
}

/** 按题号切分，没有题号的说明段落独立成块；全文没有题号时，以空行分隔题目 */
function splitBlocks(text: string, errors: TextImportError[]): QuestionBlock[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim())
  const numbered = lines.some((line) => TITLE_PATTERN.test(line))
  const blocks: QuestionBlock[] = []
  let current: QuestionBlock | undefined
  lines.forEach((content, index) => {
    const line = index + 1
    if (!content) {
      // 有题号时空行没有含义
      if (!numbered) {
        current = undefined
      }
      return
    }
    if (PAGE_PATTERN.test(content)) {
      blocks.push({ line, title: '[分页符]', lines: [] })
      current = undefined
      return
    }
    const title = TITLE_PATTERN.exec(content)?.[1]
    if (numbered && !title && !current && !parseTitle(content).type) {
      errors.push({ line, message: '这一行没有题号，已忽略' })
      return
    }
    if (title || !current || (numbered && isDescriptionLine(content))) {
      current = { line, title: title ?? content, lines: [] }
      blocks.push(current)
    } else {
      current.lines.push({ line, text: content })
    }
  })
  return blocks
}

/** 解析标题中的题型与必填标记；不认识的括号内容属于标题 */
function parseTitle(text: string) {
  let type: string | undefined
  let required = false
  let title = text.replace(TAG_PATTERN, (match, content: string) => {
    const tag = content.trim()
    if (REQUIRED_TAGS.includes(tag)) {
      required = true
      return ''
    }
    const matched = TYPE_NAMES.get(tag)
    if (matched && !type) {
      type = matched
      return ''
    }
    return match
  })
  title = title.trim()
  if (/^\*|\*$/.test(title)) {
    required = true
    title = title.replace(/^\*+|(?<!\*)\*+$/g, '').trim()
  }
  return {
    title,
    type,
    required
  }
}

/** 拆分用竖线、逗号或顿号分隔的名称 */
function splitNames(text: string): string[] {
  return text
    .split(/[|｜,，、;；]/)
    .map((item) => item.trim())
    .filter((item) => !!item)
}

/** 解析选项，末尾可标注可填写、互斥，顺序不限；题型不支持的标注保留在文案中 */
function parseOption(
  text: string,
  { allowExclusive, allowOther }: { allowExclusive: boolean; allowOther: boolean }
): SurveyOption {
  let label = text.trim()
  let other = false
  let exclusive = false
  let stripped = true
  while (stripped) {
    stripped = false
    if (allowOther && !other && OTHER_PATTERN.test(label)) {
      other = true
      stripped = true
      label = label.replace(OTHER_PATTERN, '').trim()
    }
    if (allowExclusive && !exclusive && EXCLUSIVE_PATTERN.test(label)) {
      exclusive = true
      stripped = true
      label = label.replace(EXCLUSIVE_PATTERN, '').trim()
    }
  }
  const option = createSurveyOption(toRichText(label || text))
  if (other) {
    option.other = true
  }
  if (exclusive) {
    option.exclusive = true
  }
  return option
}

/** 解析级联选项，每行一条用斜杠分隔的路径 */
function parsePaths(lines: string[]): SurveyOption[] {
  const root: SurveyOption[] = []
  for (const line of lines) {
    let list = root
    const names = line
      .split(/[/／>]/)
      .map((name) => name.trim())
      .filter((name) => !!name)
    names.slice(0, SURVEY_MAX_CASCADER_DEPTH).forEach((name, index, path) => {
      let option = list.find((item) => toPlainText(item.label) === name)
      if (!option) {
        option = { key: createSurveyKey('o_'), label: toRichText(name) }
        list.push(option)
      }
      if (index < path.length - 1) {
        option.children ??= []
        list = option.children
      }
    })
  }
  return root
}

/** 校验取值范围，返回错误原因；合法时返回空文本 */
function getRangeError(type: string, min: number, max: number): string {
  if (STAR_TYPES.includes(type)) {
    const valid = Number.isInteger(max) && max >= 1 && max <= MAX_STARS && min <= max
    return valid ? '' : `星数须为 1 到 ${MAX_STARS} 的整数`
  }
  if (min >= max) {
    return '范围的最小值须小于最大值'
  }
  if (SCALE_TYPES.includes(type)) {
    const valid = Number.isInteger(min) && Number.isInteger(max) && min >= 0 && max <= MAX_SCALE
    return valid ? '' : `量表范围须为 0 到 ${MAX_SCALE} 的整数`
  }
  if (!isStorableNumber(min) || !isStorableNumber(max)) {
    return '范围超出可以保存的数值'
  }
  if (Math.max(getDecimalPlaces(min), getDecimalPlaces(max)) > SURVEY_NUMBER_MAX_SCALE) {
    return `范围最多 ${SURVEY_NUMBER_MAX_SCALE} 位小数`
  }
  return ''
}

/** 没有标注题型时，按选项与标题推断 */
function guessType(title: string, optionCount: number): string {
  if (optionCount > 0) {
    return /多选|可多选|多项/.test(title)
      ? SurveyQuestionTypeEnum.CHECKBOX
      : SurveyQuestionTypeEnum.RADIO
  }
  return /_{3,}/.test(title) ? SurveyQuestionTypeEnum.HORZ_BLANK : SurveyQuestionTypeEnum.INPUT_TEXT
}

/** 解析一道题 */
function parseBlock(block: QuestionBlock, errors: TextImportError[]): SurveyQuestion | null {
  const parsed = parseTitle(block.title)
  const fields: Record<string, string> = {}
  const optionTexts: string[] = []
  for (const { text } of block.lines) {
    const field = FIELD_PATTERN.exec(text)
    if (field && !fields[field[1]]) {
      fields[field[1]] = field[2].trim()
    } else {
      optionTexts.push(OPTION_PATTERN.exec(text)?.[1] ?? text)
    }
  }
  const type = parsed.type ?? guessType(parsed.title, optionTexts.length)
  const addError = (message: string) => errors.push({ line: block.line, message })
  if (UNSUPPORTED_TYPES.includes(type)) {
    addError('该题型不能通过文本导入，请在设计器中添加')
    return null
  }
  const question = createQuestion(type)
  if (type === SurveyQuestionTypeEnum.PAGE_BREAK) {
    return question
  }
  if (type === SurveyQuestionTypeEnum.DESCRIPTION) {
    // 正文按原样保留，不去掉编号，也不识别字段
    const lines = block.lines.map((item) => item.text)
    const content = [parsed.title, ...lines].filter((item) => !!item).join('\n')
    question.props = { ...question.props, content: toRichText(content) }
    return question
  }
  if (!parsed.title) {
    addError('标题为空，已使用题型名称')
  } else {
    question.title = toRichText(parsed.title)
  }
  question.required = parsed.required && isRequiredSupported(type)
  if (fields['说明']) {
    question.description = toRichText(fields['说明'])
  }
  return applyContent(question, fields, optionTexts, addError)
}

/** 填入选项、行列与取值范围 */
function applyContent(
  question: SurveyQuestion,
  fields: Record<string, string>,
  optionTexts: string[],
  addError: (message: string) => void
): SurveyQuestion {
  const { type } = question
  const props: Record<string, any> = { ...question.props }
  const result: SurveyQuestion = { ...question }
  const parseOptions = () =>
    optionTexts.map((text) =>
      parseOption(text, {
        allowExclusive: SURVEY_MULTI_CHOICE_TYPES.includes(type),
        allowOther: isChoiceType(type) && type !== SurveyQuestionTypeEnum.BOOLEAN
      })
    )
  // 1. 选项
  if (type === SurveyQuestionTypeEnum.CASCADER) {
    const options = parsePaths(optionTexts)
    if (options.length > 0) {
      result.options = options
    } else {
      addError('没有识别到选项，已使用默认选项')
    }
  } else if (type === SurveyQuestionTypeEnum.BOOLEAN) {
    if (optionTexts.length === 2) {
      result.options = parseOptions()
    } else if (optionTexts.length > 0) {
      addError('判断题只能有 2 个选项，已使用默认选项')
    }
  } else if (
    isChoiceType(type) ||
    type === SurveyQuestionTypeEnum.SORT ||
    type === SurveyQuestionTypeEnum.PROPORTION
  ) {
    if (optionTexts.length > 0) {
      result.options = parseOptions()
      const names = result.options.map((option) => option.label)
      if (new Set(names).size < names.length) {
        addError('存在重复的选项，请核对')
      }
    } else {
      addError('没有识别到选项，已使用默认选项')
    }
  } else if (type === SurveyQuestionTypeEnum.MULTI_BLANK) {
    if (optionTexts.length > 0) {
      result.blanks = optionTexts.map((item) =>
        createSurveyAxis(toRichText(item), 'b_', SurveyCellTypeEnum.TEXT)
      )
    }
  } else if (type === SurveyQuestionTypeEnum.HORZ_BLANK) {
    const template = fields['句子'] ?? optionTexts[0] ?? toPlainText(question.title)
    const count = template.match(/_{3,}/g)?.length ?? 0
    if (count > 0) {
      props.template = template
      result.blanks = Array.from({ length: count }, (_, index) =>
        createSurveyAxis(`填空 ${index + 1}`, 'b_', SurveyCellTypeEnum.TEXT)
      )
    } else {
      addError('句子中没有用 ___ 标出的空位，已使用默认内容')
    }
  } else if (isFixedMatrixType(type)) {
    // 没有写「行：」时，把逐行内容当作矩阵行
    const rows = fields['行'] ? splitNames(fields['行']) : optionTexts
    if (rows.length > 0) {
      result.rows = rows.map((item) => createSurveyAxis(toRichText(item), 'r_'))
    } else {
      addError('没有识别到矩阵行，已使用默认行')
    }
    const cols = splitNames(fields['列'] ?? '')
    if (result.cols && cols.length > 0) {
      result.cols = cols.map((item): SurveyAxis =>
        createSurveyAxis(
          toRichText(item),
          'c_',
          type === SurveyQuestionTypeEnum.MATRIX_MIXED ? SurveyCellTypeEnum.TEXT : undefined
        )
      )
    } else if (result.cols) {
      addError('没有识别到矩阵列，已使用默认列')
    }
    if (type === SurveyQuestionTypeEnum.MATRIX_SELECT && fields['行'] && optionTexts.length > 0) {
      result.options = parseOptions()
    }
  } else if (optionTexts.length > 0) {
    addError('该题型没有选项，多余的内容已忽略')
  }
  // 2. 取值范围、单位与占位提示
  const range = /^(-?\d+(?:\.\d+)?)\s*(?:-|~|～|至|到)\s*(-?\d+(?:\.\d+)?)$/.exec(
    fields['范围'] ?? ''
  )
  if (fields['范围'] && !range) {
    addError('范围格式不正确，请写成 1-10')
  } else if (range && [...RANGE_TYPES, ...STAR_TYPES].includes(type)) {
    const min = Number(range[1])
    const max = Number(range[2])
    const rangeError = getRangeError(type, min, max)
    if (rangeError) {
      addError(`${rangeError}，已使用默认范围`)
    } else {
      props.max = max
      if (!STAR_TYPES.includes(type)) {
        props.min = min
      }
      // 范围写到几位小数，就允许填写几位小数
      const places = Math.max(getDecimalPlaces(min), getDecimalPlaces(max))
      if (places > 0 && PRECISION_TYPES.includes(type)) {
        props.precision = places
      }
    }
  }
  if (
    fields['单位'] &&
    (type === SurveyQuestionTypeEnum.INPUT_NUMBER || type === SurveyQuestionTypeEnum.SLIDER)
  ) {
    props.unit = fields['单位']
  }
  if (fields['提示'] && type.startsWith('input_')) {
    props.placeholder = fields['提示']
  }
  return patchObject(result, { props: Object.keys(props).length > 0 ? props : undefined })
}

/**
 * 把粘贴的文本解析为题目
 *
 * 标题以题号开头，题型写在方括号内；没有标注时按是否有选项推断
 */
export function parseTextQuestions(text: string): TextImportResult {
  const errors: TextImportError[] = []
  if (text.length > TEXT_IMPORT_MAX_LENGTH) {
    return {
      questions: [],
      errors: [{ line: 1, message: `内容不能超过 ${TEXT_IMPORT_MAX_LENGTH} 个字符` }]
    }
  }
  const blocks = splitBlocks(text, errors)
  if (blocks.length > TEXT_IMPORT_MAX_QUESTIONS) {
    errors.push({
      line: blocks[TEXT_IMPORT_MAX_QUESTIONS].line,
      message: `单次最多导入 ${TEXT_IMPORT_MAX_QUESTIONS} 题，之后的内容已忽略`
    })
  }
  const questions = blocks
    .slice(0, TEXT_IMPORT_MAX_QUESTIONS)
    .map((block) => parseBlock(block, errors))
    .filter((question): question is SurveyQuestion => !!question)
  return {
    questions,
    errors
  }
}
