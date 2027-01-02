import type { LocationQuery } from 'vue-router'

import type { LocalizedSurvey } from '@/views/survey/components/schema'

import { SurveyShareParamEnum } from '@/utils/constants'
import {
  applySurveyLocale,
  getSurveyLocales,
  resolveSurveyLocale,
  SURVEY_LOCALE_REGEX
} from '@/views/survey/components/schema'
import { provideSurveyText } from '@/views/survey/utils'

/** 获取链接指定的语言，没有指定或格式不正确时为空 */
export function getQueryLocale(query: LocationQuery): string {
  const value = query[SurveyShareParamEnum.LANG]
  const locale = String((Array.isArray(value) ? value[0] : value) ?? '').trim()
  return SURVEY_LOCALE_REGEX.test(locale) ? locale : ''
}

/**
 * 问卷的当前语言；切换时只替换展示文案，答案、页码与计时不受影响
 *
 * @param getSurvey 当前问卷的原文，没有加载时为空
 */
export function useSurveyLocale(getSurvey: () => LocalizedSurvey | undefined) {
  const requestedLocale = ref('') // 链接指定或手动选择的语言，空表示使用默认语言

  const locales = computed(() => getSurveyLocales(getSurvey()?.schema))
  const locale = computed({
    get: () => resolveSurveyLocale(getSurvey()?.schema.i18n, requestedLocale.value),
    set: (value) => {
      requestedLocale.value = value
    }
  }) // 实际展示的语言
  const localized = computed(() => {
    const survey = getSurvey()
    return survey && applySurveyLocale(survey.schema, survey, locale.value)
  }) // 当前语言的问卷

  const t = provideSurveyText(() => {
    const survey = getSurvey()
    if (!survey) {
      return requestedLocale.value || undefined
    }
    return survey.schema.i18n ? locale.value : undefined
  })

  return {
    locale,
    locales,
    localized,
    requestedLocale,
    t
  }
}
