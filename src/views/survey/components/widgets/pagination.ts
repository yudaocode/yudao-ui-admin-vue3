import type { SurveyQuestion } from '@/api/survey/schema'

import { SurveyPaginationModeEnum, SurveyQuestionTypeEnum } from '@/utils/constants'

import { isAnswerable } from '../schema'

/** 填报页的一页 */
export interface SurveyPage {
  id: string // 页标识，取首个分页符或题目 Key，题目显隐变化时保持稳定
  questions: SurveyQuestion[] // 当前可见的题目
}

/** 按分页符切分；被跳过的分页符同样生效，避免前后两页合并 */
function buildBreakPages(questions: SurveyQuestion[], visibleKeys: Set<string>): SurveyPage[] {
  const pages: SurveyPage[] = [{ id: 'start', questions: [] }]
  for (const question of questions) {
    if (question.type === SurveyQuestionTypeEnum.PAGE_BREAK) {
      pages.push({ id: question.key, questions: [] })
    } else if (visibleKeys.has(question.key)) {
      pages[pages.length - 1].questions.push(question)
    }
  }
  return pages.filter((page) => page.questions.length > 0)
}

/** 一题一页；图文说明与其后的题目同页，末尾的说明并入最后一页 */
function buildSinglePages(questions: SurveyQuestion[]): SurveyPage[] {
  const pages: SurveyPage[] = []
  let pending: SurveyQuestion[] = []
  for (const question of questions) {
    pending.push(question)
    if (isAnswerable(question.type)) {
      pages.push({ id: question.key, questions: pending })
      pending = []
    }
  }
  if (pages.length === 0) {
    return pending.length > 0 ? [{ id: 'start', questions: pending }] : []
  }
  pages[pages.length - 1].questions.push(...pending)
  return pages
}

/** 按分页模式切分题目，空页自动跳过 */
export function buildPages(
  questions: SurveyQuestion[],
  visibleKeys: Set<string>,
  mode: string
): SurveyPage[] {
  if (mode === SurveyPaginationModeEnum.PAGE) {
    return buildBreakPages(questions, visibleKeys)
  }
  const visibleQuestions = questions.filter(
    (question) =>
      question.type !== SurveyQuestionTypeEnum.PAGE_BREAK && visibleKeys.has(question.key)
  )
  if (mode === SurveyPaginationModeEnum.ONE_BY_ONE) {
    return buildSinglePages(visibleQuestions)
  }
  return visibleQuestions.length > 0 ? [{ id: 'start', questions: visibleQuestions }] : []
}
