import type { SurveyQuestion } from '@/api/survey/types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'

import { isAnswerable } from '../../schema'

/** 设计器中的一页，由分页符隔开 */
export interface DesignerPage {
  index: number // 页下标，从 0 开始
  startIndex: number // 首题在全部题目中的下标
  endIndex: number // 末题之后的下标，不含分页符
  breakKey?: string // 页尾的分页符，最后一页没有
  questions: SurveyQuestion[] // 本页题目，不含分页符
  questionCount: number // 可答题数量
}

/** 按分页符拆分题目；没有分页符时为 1 页，首尾或连续的分页符会产生空白页 */
export function buildDesignerPages(questions: SurveyQuestion[]): DesignerPage[] {
  const pages: DesignerPage[] = []
  let startIndex = 0
  const addPage = (endIndex: number, breakKey?: string) => {
    const items = questions.slice(startIndex, endIndex)
    pages.push({
      index: pages.length,
      startIndex,
      endIndex,
      breakKey,
      questions: items,
      questionCount: items.filter((question) => isAnswerable(question.type)).length
    })
    startIndex = endIndex + 1
  }
  questions.forEach((question, index) => {
    if (question.type === SurveyQuestionTypeEnum.PAGE_BREAK) {
      addPage(index, question.key)
    }
  })
  addPage(questions.length)
  return pages
}

/** 能否与相邻页换序；空白页参与换序会使分页符落在首尾或连续出现 */
export function isPageMovable(
  pages: DesignerPage[],
  pageIndex: number,
  direction: -1 | 1
): boolean {
  return [pages[pageIndex], pages[pageIndex + direction]].every((page) => !!page?.questions.length)
}

/** 交换两页的题目，分页符留在原来的页间位置 */
export function swapPages(
  questions: SurveyQuestion[],
  pageIndex: number,
  targetIndex: number
): SurveyQuestion[] {
  const pages = buildDesignerPages(questions)
  const contents = pages.map((page) => page.questions)
  ;[contents[pageIndex], contents[targetIndex]] = [contents[targetIndex], contents[pageIndex]]
  return contents.flatMap((items, index) => [
    ...items,
    ...questions.slice(pages[index].endIndex, pages[index].endIndex + 1)
  ])
}
