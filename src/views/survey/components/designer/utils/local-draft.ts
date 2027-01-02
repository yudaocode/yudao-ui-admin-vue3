import type { SurveySchema } from '@/api/survey/types'

import { isNumber, isString } from '@/utils'

/** 可比较、可备份的问卷内容 */
interface DraftContent {
  title: string // 问卷标题
  description: string // 问卷说明
  schema: SurveySchema // 问卷内容
}

/** 本地备份 */
export interface LocalDraft {
  document: DraftContent // 未保存的内容
  time: number // 备份时间，毫秒时间戳
}

/** 获取备份的存储键；同一浏览器可能切换账号，按用户隔离 */
export function getLocalDraftKey(userId: number | string, surveyId: number): string {
  return `survey-designer:${userId}:${surveyId}`
}

/** 获取冲突备份的存储键；与自动备份分开，继续编辑或保存时不会被覆盖 */
export function getConflictDraftKey(userId: number | string, surveyId: number): string {
  return `${getLocalDraftKey(userId, surveyId)}:conflict`
}

/** 序列化备份 */
export function stringifyLocalDraft(document: DraftContent, time: number): string {
  return JSON.stringify({ document, time })
}

/** 解析备份，内容损坏时返回 null */
export function parseLocalDraft(text: string | null): LocalDraft | null {
  if (!text) {
    return null
  }
  try {
    const { document, time } = JSON.parse(text) as LocalDraft
    const questions: unknown = document?.schema?.questions
    const valid =
      isNumber(time) &&
      isString(document?.title) &&
      isString(document.description) &&
      Array.isArray(questions) &&
      questions.every((question) => isString(question?.key) && isString(question.type))
    return valid ? { document, time } : null
  } catch {
    return null
  }
}

/** 转为可比较的形态：去掉空字段并按字段名排序；服务端序列化后字段顺序与空值会变化 */
function normalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalize)
  }
  if (typeof value !== 'object' || value === null) {
    return value
  }
  const entries = Object.entries(value)
    .filter(([, item]) => item !== null && item !== undefined)
    .map(([key, item]) => [key, normalize(item)] as const)
    .sort(([a], [b]) => (a < b ? -1 : 1))
  return Object.fromEntries(entries)
}

/** 两份内容是否一致，忽略字段顺序与空字段 */
export function isSameContent(a: DraftContent, b: DraftContent): boolean {
  const toComparable = ({ title, description, schema }: DraftContent) =>
    JSON.stringify(
      normalize({
        title,
        description,
        schema
      })
    )
  return toComparable(a) === toComparable(b)
}
