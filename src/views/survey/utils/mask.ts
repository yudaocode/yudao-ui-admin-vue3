import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { isMobile } from '@/utils/validator'

/** 保留首尾字符，中间替换为星号；太短无法保留首尾时全部替换 */
function maskMiddle(text: string, head: number, tail: number): string {
  const hidden = text.length - head - tail
  return hidden > 0
    ? text.slice(0, head) + '*'.repeat(hidden) + text.slice(text.length - tail)
    : '*'.repeat(text.length)
}

/** 手机号脱敏，例如 138****1234 */
export function maskMobile(text: string): string {
  return maskMiddle(text, 3, 4)
}

/** 邮箱脱敏，例如 ab***@domain.com；用户名不超过 2 个字符时只保留第一个 */
export function maskEmail(text: string): string {
  const index = text.lastIndexOf('@')
  if (index <= 0) {
    return maskMiddle(text, 1, 0)
  }
  return `${text.slice(0, index > 2 ? 2 : 1)}***${text.slice(index)}`
}

/** 身份证号脱敏，例如 1101**********1234 */
export function maskIdCard(text: string): string {
  return maskMiddle(text, 4, 4)
}

/** 提交人脱敏，只处理手机号格式的名称 */
export function maskUserName(name?: string | null): string {
  return isMobile(name) ? maskMobile(name!) : (name ?? '')
}

/** 按题型为答案文本脱敏，只处理手机号、邮箱、身份证题，其它题型原样返回 */
export function maskAnswerText(type: string, text: string): string {
  if (!text) {
    return text
  }
  switch (type) {
    case SurveyQuestionTypeEnum.INPUT_MOBILE:
      return maskMobile(text)
    case SurveyQuestionTypeEnum.INPUT_EMAIL:
      return maskEmail(text)
    case SurveyQuestionTypeEnum.INPUT_ID_CARD:
      return maskIdCard(text)
    default:
      return text
  }
}
