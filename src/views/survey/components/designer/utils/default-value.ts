import type { SurveyQuestion, SurveySchema } from '@/api/survey/types'

import { getKeys, getQuestionMap, isChoiceType, isDynamicOption } from '../../schema'
import { isSameOptionSource } from './option-source'
import { mapList, patchObject } from './question'
import { mapDefaultKeys } from './remap'

/**
 * 去掉选择题默认值中已失效的选项
 *
 * 动态选项随时变化，只在更换选项来源时清除；静态选项以题目当前的选项为准
 */
function cleanDefaultValue(question: SurveyQuestion, previous?: SurveyQuestion): SurveyQuestion {
  const { props } = question
  if (question === previous || !props?.defaultValue || !isChoiceType(question.type)) {
    return question
  }
  const keys = new Set(getKeys(question.options))
  let { defaultValue } = props
  if (!isDynamicOption(question)) {
    defaultValue = mapDefaultKeys(defaultValue, (key) => (keys.has(key) ? key : undefined))
  } else if (previous && !isSameOptionSource(previous, question)) {
    defaultValue = undefined
  }
  return patchObject(question, { props: patchObject(props, { defaultValue }) })
}

/** 修改选项后，同步清理各题的默认值 */
export function cleanDefaultValues(previous: SurveySchema, next: SurveySchema): SurveySchema {
  const questionMap = getQuestionMap(previous)
  return patchObject(next, {
    questions: mapList(next.questions, (question) =>
      cleanDefaultValue(question, questionMap.get(question.key))
    )
  })
}
