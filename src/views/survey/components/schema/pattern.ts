export const SURVEY_MAX_PATTERN_LENGTH = 200 // 自定义正则的最大字数

export const SURVEY_MAX_PATTERN_MESSAGE_LENGTH = 100 // 正则不匹配时提示的最大字数

/** 创建正则，语法不正确时返回 null；优先按完整字符匹配，使表情等字符与后端一样算 1 个 */
export function createSurveyPattern(pattern: string): RegExp | null {
  for (const flags of ['u', '']) {
    try {
      return new RegExp(pattern, flags)
    } catch {
      // u 模式不接受多余的转义，再按普通模式尝试
    }
  }
  return null
}

/** 文本是否匹配自定义正则；正则为空或不可用时不限制，避免填写者无法提交 */
export function isSurveyPatternMatched(pattern: string, text: string): boolean {
  return !pattern || (createSurveyPattern(pattern)?.test(text) ?? true)
}
