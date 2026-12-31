import type { InjectionKey } from 'vue'

import type { SurveyQuestion } from '@/api/survey/types'

import { useDesigner } from './use-designer'

/** 富文本编辑请求 */
export interface RichTextRequest {
  title: string // 弹窗标题
  value?: string // 当前内容
  questionKey?: string // 所在题目，只能引用它之前的题目；缺省时不能插入引用
  maxLength?: number // 内容的最大长度，含排版标签；缺省时不限制
  colorEnabled?: boolean // 是否可以设置文字颜色，缺省时不可以
  onConfirm: (html: string) => void // 确定后的回调
}

export const RICH_TEXT_KEY: InjectionKey<(request: RichTextRequest) => void> =
  Symbol('survey-rich-text')

/** 获取打开富文本弹窗的方法；整个设计器共用一个弹窗，避免每道题都创建编辑器 */
export function useRichText() {
  const openRichText = inject(RICH_TEXT_KEY)
  if (!openRichText) {
    throw new Error('只能在问卷设计器内使用')
  }
  return openRichText
}

/** 获取编辑图文内容的方法，画布与属性面板共用 */
export function useContentEditor() {
  const { editQuestion } = useDesigner()
  const openRichText = useRichText()

  return (question: SurveyQuestion) =>
    openRichText({
      title: '图文内容',
      value: question.props?.content,
      questionKey: question.key,
      onConfirm: (html) =>
        editQuestion({ ...question, props: { ...question.props, content: html } }, true)
    })
}
