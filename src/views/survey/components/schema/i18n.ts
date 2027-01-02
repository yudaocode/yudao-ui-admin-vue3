import type {
  SurveyAxis,
  SurveyI18nConfig,
  SurveyOption,
  SurveyQuestion,
  SurveyQuestionTranslation,
  SurveySchema
} from '@/api/survey/types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'

export const SURVEY_DEFAULT_LOCALE = 'zh-CN' // 没有设置多语言时的语言

export const SURVEY_MAX_LOCALES = 10 // 启用的语言数量上限，含默认语言

export const SURVEY_LOCALE_REGEX = /^[a-z]{2,3}(-[a-z0-9]{2,4})?$/i // 语言代码的格式，与后端一致

export const SURVEY_LOCALE_OPTIONS = [
  { label: '简体中文', value: 'zh-CN' },
  { label: '繁體中文', value: 'zh-TW' },
  { label: 'English', value: 'en-US' },
  { label: '日本語', value: 'ja-JP' },
  { label: '한국어', value: 'ko-KR' },
  { label: 'Français', value: 'fr-FR' },
  { label: 'Deutsch', value: 'de-DE' },
  { label: 'Español', value: 'es-ES' }
] // 内置语言，名称使用该语言自己的写法

/** 问卷标题与说明 */
export interface SurveyMeta {
  title: string // 问卷标题
  description: string // 问卷说明
}

/** 切换语言后的问卷 */
export interface LocalizedSurvey extends SurveyMeta {
  schema: SurveySchema // 问卷内容
}

/** 两个语言代码是否相同，忽略大小写 */
export function isSameLocale(left?: string, right?: string): boolean {
  return (left ?? '').toLowerCase() === (right ?? '').toLowerCase()
}

/** 获取语言名称；自定义语言使用浏览器提供的名称，不支持时展示代码 */
export function getSurveyLocaleName(locale: string): string {
  const option = SURVEY_LOCALE_OPTIONS.find((item) => isSameLocale(item.value, locale))
  if (option) {
    return option.label
  }
  try {
    return new Intl.DisplayNames([locale], { type: 'language' }).of(locale) ?? locale
  } catch {
    return locale
  }
}

/** 获取问卷启用的语言，没有设置多语言时为空 */
export function getSurveyLocales(schema?: SurveySchema): string[] {
  return schema?.i18n?.locales ?? []
}

/** 匹配要展示的语言，忽略大小写；没有启用该语言时使用默认语言 */
export function resolveSurveyLocale(
  i18n: SurveyI18nConfig | null | undefined,
  locale?: string
): string {
  return (
    i18n?.locales?.find((item) => isSameLocale(item, locale)) ||
    i18n?.defaultLocale ||
    SURVEY_DEFAULT_LOCALE
  )
}

/** 读取译文，空白译文返回原文 */
function pickText<T extends string | undefined>(translation: string | undefined, text: T): T {
  return translation?.trim() ? (translation as T) : text
}

/** 翻译选项，含下级选项；保留原文，供识图回填按原文匹配选项 */
function translateOptions(
  options: SurveyOption[] | undefined,
  texts: Record<string, string> | undefined
): SurveyOption[] | undefined {
  if (!options || !texts) {
    return options
  }
  return options.map((option) => ({
    ...option,
    label: pickText(texts[option.key], option.label),
    sourceLabel: option.sourceLabel ?? option.label,
    ...(option.children ? { children: translateOptions(option.children, texts) } : {})
  }))
}

/** 翻译矩阵行、矩阵列或填空项，含单元格选项 */
function translateAxes(
  axes: SurveyAxis[] | undefined,
  texts: Record<string, string> | undefined,
  optionTexts: Record<string, string> | undefined
): SurveyAxis[] | undefined {
  return axes?.map((axis) => ({
    ...axis,
    label: pickText(texts?.[axis.key], axis.label),
    ...(axis.options ? { options: translateOptions(axis.options, optionTexts) } : {})
  }))
}

/** 统计句子中的空位数 */
function countBlanks(template: string): number {
  return template.match(/_{3,}/g)?.length ?? 0
}

/** 翻译题型属性中的文案；题目没有设置的属性不增加 */
function translateProps(
  question: SurveyQuestion,
  translation: SurveyQuestionTranslation
): Record<string, any> | undefined {
  if (!question.props) {
    return undefined
  }
  const result = { ...question.props }
  const texts: Record<string, string | undefined> = {
    placeholder: translation.placeholder,
    otherPlaceholder: translation.otherPlaceholder,
    lowText: translation.minLabel,
    highText: translation.maxLabel
  }
  if (question.type !== SurveyQuestionTypeEnum.HORZ_BLANK) {
    texts.content = translation.content
  } else if (countBlanks(translation.content ?? '') === countBlanks(result.template ?? '')) {
    // 空位数与原文不一致时，答案会填到错误的位置，此时展示原文
    texts.template = translation.content
  }
  for (const [name, text] of Object.entries(texts)) {
    if (result[name]) {
      result[name] = pickText(text, result[name])
    }
  }
  return result
}

/** 翻译题目，含子表单的子题 */
function translateQuestion(
  question: SurveyQuestion,
  translations: Record<string, SurveyQuestionTranslation>
): SurveyQuestion {
  const translation = translations[question.key]
  const children = question.children?.map((child) => translateQuestion(child, translations))
  if (!translation) {
    return children ? { ...question, children } : question
  }
  const { columns, options, rows } = translation
  const result: SurveyQuestion = {
    ...question,
    title: pickText(translation.title, question.title),
    description: pickText(translation.description, question.description),
    options: translateOptions(question.options, options),
    rows: translateAxes(question.rows, rows, options),
    cols: translateAxes(question.cols, columns, options),
    blanks: translateAxes(question.blanks, columns, options),
    children,
    props: translateProps(question, translation)
  }
  // 原题没有的字段不增加空值
  return Object.fromEntries(
    Object.entries(result).filter(([, value]) => value !== undefined)
  ) as unknown as SurveyQuestion
}

/**
 * 获取指定语言的问卷，不修改入参；没有翻译的文案展示原文，Key、逻辑、校验规则与答案不变
 *
 * @param schema 问卷内容
 * @param meta 问卷标题与说明
 * @param locale 语言代码，忽略大小写；没有启用时使用默认语言
 */
export function applySurveyLocale(
  schema: SurveySchema,
  meta: SurveyMeta,
  locale?: string
): LocalizedSurvey {
  const { title, description } = meta
  const translation = schema.i18n?.translations?.[resolveSurveyLocale(schema.i18n, locale)]
  if (!translation) {
    return {
      title,
      description,
      schema
    }
  }
  const { questions } = translation
  const submitButtonText = pickText(translation.submitButtonText, schema.style.submitButtonText)
  return {
    title: pickText(translation.title, title),
    description: pickText(translation.description, description),
    schema: {
      ...schema,
      welcome: pickText(translation.welcome, schema.welcome),
      questions: questions
        ? schema.questions.map((question) => translateQuestion(question, questions))
        : schema.questions,
      style: { ...schema.style, submitButtonText }
    }
  }
}
