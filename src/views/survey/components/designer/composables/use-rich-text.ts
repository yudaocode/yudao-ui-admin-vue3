import type { InjectionKey } from 'vue'

/** 富文本编辑请求 */
export interface RichTextRequest {
  title: string // 弹窗标题
  value?: string // 当前内容
  questionKey?: string // 所在题目，只能引用它之前的题目；缺省时不能插入引用
  maxLength?: number // 内容的最大长度，含排版标签；缺省时不限制
  onConfirm: (html: string) => void // 确定后的回调
}

export const RICH_TEXT_KEY: InjectionKey<(request: RichTextRequest) => void> =
  Symbol('survey-rich-text')

/** 获取打开富文本弹窗的方法；整个设计器共用一个弹窗，避免每道题都创建编辑器 */
export function useRichText() {
  return inject(RICH_TEXT_KEY)!
}
