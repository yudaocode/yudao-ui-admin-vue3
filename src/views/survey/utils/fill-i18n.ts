import type { Language } from 'element-plus/es/locale'
import type { InjectionKey } from 'vue'

import { localeContextKey } from 'element-plus'
import en from 'element-plus/es/locale/lang/en'
import ja from 'element-plus/es/locale/lang/ja'
import ko from 'element-plus/es/locale/lang/ko'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import zhTw from 'element-plus/es/locale/lang/zh-tw'

import { enUS } from './fill-locales/en-us'
import { jaJP } from './fill-locales/ja-jp'
import { koKR } from './fill-locales/ko-kr'
import { zhCN } from './fill-locales/zh-cn'
import { zhTW } from './fill-locales/zh-tw'

/** 填写端文案的标识 */
export type SurveyTextKey = keyof typeof zhCN

/** 获取填写端文案，params 替换文案中的 {name} */
export type SurveyTranslator = (
  key: SurveyTextKey,
  params?: Record<string, number | string>
) => string

/** 内置文案的语言 */
type SurveyTextLocale = 'en-US' | 'ja-JP' | 'ko-KR' | 'zh-CN' | 'zh-TW'

const TEXTS: Record<SurveyTextLocale, Record<SurveyTextKey, string>> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  'en-US': enUS,
  'ja-JP': jaJP,
  'ko-KR': koKR
}

const ELEMENT_LOCALES: Record<SurveyTextLocale, Language> = {
  'zh-CN': zhCn,
  'zh-TW': zhTw,
  'en-US': en,
  'ja-JP': ja,
  'ko-KR': ko
} // 日期选择器、下拉框等组件自带文案的语言

const TRADITIONAL_REGIONS = ['hant', 'hk', 'mo', 'tw'] // 使用繁体中文的地区与文字代码

const SURVEY_TEXT_KEY: InjectionKey<SurveyTranslator> = Symbol('survey-text')

/** 校验提示的识别规则：由简体中文的提示生成，占位参数匹配任意内容 */
const ERROR_PATTERNS = (Object.keys(zhCN) as SurveyTextKey[])
  .filter((key) => key.startsWith('error') && key !== 'errorItem' && key !== 'errorCount')
  .map((key) => {
    const names: string[] = []
    const source = zhCN[key].replace(/\{(\w+)\}/g, (_, name: string) => {
      names.push(name)
      return '(.+)'
    })
    return {
      key,
      names,
      regex: new RegExp(`^${source}$`)
    }
  })

/** 匹配内置文案的语言：中文区分简繁，没有内置文案的语言使用英文；为空时使用简体中文 */
function getTextLocale(locale?: string): SurveyTextLocale {
  const [language, region = ''] = (locale || 'zh-CN').toLowerCase().split('-')
  switch (language) {
    case 'ja':
      return 'ja-JP'
    case 'ko':
      return 'ko-KR'
    case 'zh':
      return TRADITIONAL_REGIONS.includes(region) ? 'zh-TW' : 'zh-CN'
    default:
      return 'en-US'
  }
}

/** 获取指定语言的填写端文案 */
export function getSurveyText(
  locale: string | undefined,
  key: SurveyTextKey,
  params: Record<string, number | string> = {}
): string {
  return TEXTS[getTextLocale(locale)][key].replace(/\{(\w+)\}/g, (token, name: string) =>
    String(params[name] ?? token)
  )
}

/**
 * 为当前组件及其下级提供填写端文案，语言切换后自动更新
 *
 * @param getLocale 当前语言；返回空表示问卷没有设置语言，使用简体中文，组件自带文案跟随系统
 */
export function provideSurveyText(getLocale: () => string | undefined): SurveyTranslator {
  const parentLocale = inject(localeContextKey, undefined)
  const translate: SurveyTranslator = (key, params) => getSurveyText(getLocale(), key, params)
  provide(SURVEY_TEXT_KEY, translate)
  provide(
    localeContextKey,
    computed(() => {
      const locale = getLocale()
      return locale ? ELEMENT_LOCALES[getTextLocale(locale)] : parentLocale?.value
    })
  )
  return translate
}

/** 获取填写端文案；页面没有设置语言时使用简体中文 */
export function useSurveyText(): SurveyTranslator {
  return inject(SURVEY_TEXT_KEY, () => (key, params) => getSurveyText(undefined, key, params), true)
}

/** 翻译校验提示中的位置：动态行、未命名的填空项按序号翻译，其余为题目自带的文案 */
function translateErrorLabel(label: string, t: SurveyTranslator): string {
  return label
    .replace(/^第 (\d+) 行/, (_, index: string) => t('rowNumber', { index }))
    .replace(/^第 (\d+) 空$/, (_, index: string) => t('blankNumber', { index }))
}

/** 翻译校验提示；题目自定义的提示无法识别，保持原文 */
export function translateSurveyError(message: string, t: SurveyTranslator): string {
  const [, label, content] = /^「(.*)」(.*)$/.exec(message) ?? []
  if (label !== undefined) {
    return t('errorItem', {
      label: translateErrorLabel(label, t),
      message: translateSurveyError(content, t)
    })
  }
  for (const { key, names, regex } of ERROR_PATTERNS) {
    const match = regex.exec(message)
    if (match) {
      return t(key, Object.fromEntries(names.map((name, index) => [name, match[index + 1]])))
    }
  }
  return message
}
