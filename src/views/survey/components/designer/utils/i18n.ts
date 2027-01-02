import type {
  SurveyAxis,
  SurveyI18nConfig,
  SurveyOption,
  SurveyQuestion,
  SurveyQuestionTranslation,
  SurveySchema
} from '@/api/survey/types'

import type { DesignerDocument } from '../composables/use-designer'

import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'

import { isDynamicOption } from '../../schema'
import { getQuestionLabels } from './question'

const TITLE_MAX_LENGTH = 200 // 问卷标题的最大长度
const DESCRIPTION_MAX_LENGTH = 1000 // 问卷说明的最大长度，含排版标签
const SUBMIT_TEXT_MAX_LENGTH = 50 // 提交按钮译文的最大长度，外文通常比中文长

/** 一条需要翻译的文案 */
export interface TranslationField {
  id: string // 唯一标识，由保存位置拼接
  path: string[] // 在译文中的保存位置
  name: string // 文案用途
  source: string // 原文
  html: boolean // 是否支持排版
  maxLength?: number // 译文的最大长度，缺省时不限
}

/** 一组需要翻译的文案：问卷信息，或一道题目 */
export interface TranslationGroup {
  key: string // 题目 Key，问卷信息为空串
  title: string // 分组名称
  fields: TranslationField[]
}

/** 收集选项文案，含下级选项 */
function getOptionEntries(options?: SurveyOption[]): [string, string][] {
  return (options ?? []).flatMap((option) => [
    [option.key, option.label] as [string, string],
    ...getOptionEntries(option.children)
  ])
}

/** 收集题目文案；动态选项的文案来自外部，不在问卷中翻译 */
function getQuestionFields(question: SurveyQuestion, namePrefix = ''): TranslationField[] {
  const fields: TranslationField[] = []
  const addField = (path: string[], name: string, source?: string, html = true) => {
    if (source?.trim()) {
      const fullPath = ['questions', question.key, ...path]
      fields.push({
        id: fullPath.join('/'),
        path: fullPath,
        name: namePrefix + name,
        source,
        html
      })
    }
  }
  const addAxes = (axes: SurveyAxis[] | undefined, field: string, name: string) => {
    axes?.forEach((axis, index) => {
      addField([field, axis.key], `${name} ${index + 1}`, axis.label)
      getOptionEntries(axis.options).forEach(([key, label]) =>
        addField(['options', key], `${name} ${index + 1} 的选项`, label)
      )
    })
  }
  const props = question.props ?? {}
  addField(['title'], '标题', question.title)
  addField(['description'], '说明', question.description)
  addField(
    ['content'],
    question.type === SurveyQuestionTypeEnum.HORZ_BLANK ? '句子' : '图文内容',
    question.type === SurveyQuestionTypeEnum.HORZ_BLANK ? props.template : props.content
  )
  addField(['placeholder'], '占位提示', props.placeholder, false)
  if (!isDynamicOption(question)) {
    getOptionEntries(question.options).forEach(([key, label], index) =>
      addField(['options', key], `选项 ${index + 1}`, label)
    )
  }
  addAxes(question.rows, 'rows', '矩阵行')
  addAxes(question.cols, 'columns', '矩阵列')
  addAxes(question.blanks, 'columns', '填空项')
  addField(['minLabel'], '最低分文案', props.lowText)
  addField(['maxLabel'], '最高分文案', props.highText)
  addField(['otherPlaceholder'], '补充说明提示', props.otherPlaceholder, false)
  question.children?.forEach((child, index) =>
    fields.push(...getQuestionFields(child, `${namePrefix}子题 ${index + 1} `))
  )
  return fields
}

/** 获取问卷中全部需要翻译的文案，没有填写的原文不包含 */
export function getTranslationGroups({
  title,
  description,
  schema
}: DesignerDocument): TranslationGroup[] {
  const surveyFields: TranslationField[] = [
    { name: '问卷标题', source: title, html: false, maxLength: TITLE_MAX_LENGTH, field: 'title' },
    {
      name: '问卷说明',
      source: description,
      html: true,
      maxLength: DESCRIPTION_MAX_LENGTH,
      field: 'description'
    },
    { name: '欢迎语', source: schema.welcome ?? '', html: true, field: 'welcome' },
    {
      name: '提交按钮',
      source: schema.style.submitButtonText ?? '',
      html: false,
      maxLength: SUBMIT_TEXT_MAX_LENGTH,
      field: 'submitButtonText'
    }
  ]
    .filter(({ source }) => source.trim())
    .map(({ field, ...item }) => ({ ...item, id: field, path: [field] }))
  const labels = getQuestionLabels(schema.questions)
  const questionGroups = schema.questions.map((question) => ({
    key: question.key,
    title: labels.get(question.key) ?? question.key,
    fields: getQuestionFields(question)
  }))
  return [{ key: '', title: '问卷信息', fields: surveyFields }, ...questionGroups].filter(
    (group) => group.fields.length > 0
  )
}

/** 读取一种语言的译文，返回文案标识 → 译文 */
export function readTranslations(
  i18n: SurveyI18nConfig | null | undefined,
  locale: string,
  fields: TranslationField[]
): Record<string, string> {
  const result: Record<string, string> = {}
  for (const { id, path } of fields) {
    const value = path.reduce<any>((data, name) => data?.[name], i18n?.translations?.[locale])
    if (typeof value === 'string' && value) {
      result[id] = value
    }
  }
  return result
}

/** 译文是否已填写；只有图片的富文本也算已填写 */
export function isTranslated(text?: string): boolean {
  return !!toPlainText(text) || /<(img|table|hr)\b/i.test(text ?? '')
}

/** 由文案标识 → 译文组装一种语言的译文，只保留当前问卷中已填写的文案 */
export function buildTranslation(
  values: Record<string, string>,
  fields: TranslationField[]
): Record<string, any> {
  const result: Record<string, any> = {}
  for (const { id, path } of fields) {
    if (!isTranslated(values[id])) {
      continue
    }
    const parent = path.slice(0, -1).reduce((data, name) => (data[name] ??= {}), result)
    parent[path[path.length - 1]] = values[id].trim()
  }
  return result
}

/** 改写各语言的题目译文；没有变化时返回原配置 */
function mapQuestionTranslations(
  i18n: SurveyI18nConfig,
  mapper: (entry: [string, SurveyQuestionTranslation]) => [string, SurveyQuestionTranslation][]
): SurveyI18nConfig {
  let changed = false
  const translations = Object.entries(i18n.translations ?? {}).map(([locale, translation]) => {
    const entries = Object.entries(translation.questions ?? {})
    const nextEntries = entries.flatMap(mapper)
    if (
      entries.length === nextEntries.length &&
      entries.every(([key], index) => key === nextEntries[index][0])
    ) {
      return [locale, translation]
    }
    changed = true
    return [locale, { ...translation, questions: Object.fromEntries(nextEntries) }]
  })
  return changed ? { ...i18n, translations: Object.fromEntries(translations) } : i18n
}

/** 去掉已删除题目的译文 */
export function cleanTranslations(schema: SurveySchema): SurveySchema {
  if (!schema.i18n) {
    return schema
  }
  const keys = new Set(
    schema.questions.flatMap((question) => [
      question.key,
      ...(question.children ?? []).map((child) => child.key)
    ])
  )
  const i18n = mapQuestionTranslations(schema.i18n, (entry) => (keys.has(entry[0]) ? [entry] : []))
  return i18n === schema.i18n ? schema : { ...schema, i18n }
}

/** 题目更换 Key 后，译文沿用到新的题目 */
export function renameTranslation(
  schema: SurveySchema,
  key: string,
  nextKey: string
): SurveySchema {
  if (!schema.i18n) {
    return schema
  }
  const i18n = mapQuestionTranslations(schema.i18n, ([item, value]) => [
    [item === key ? nextKey : item, value]
  ])
  return i18n === schema.i18n ? schema : { ...schema, i18n }
}
