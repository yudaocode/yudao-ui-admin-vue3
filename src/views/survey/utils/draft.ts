import type { SurveyAnswers } from '@/api/survey/types'

const PREFIX = 'survey-fill-draft:'
const MAX_AGE = 7 * 24 * 60 * 60 * 1000 // 草稿保留 7 天

/** 本地草稿 */
export interface SurveyFillDraft {
  clientAnswerId: string // 提交标识，恢复后沿用，避免重复提交
  version: number // 填写时的版本号
  answers: SurveyAnswers // 答案，不含敏感题
  duration: number // 已累计的作答秒数
  switchScreenCount?: number // 已累计的切屏次数，旧草稿没有
  savedAt: number // 保存时间，毫秒时间戳
}

/** 获取草稿键；身份只保存散列，不在浏览器中留下手机号、工号等原文 */
export function getDraftKey(scope: string, identity = ''): string {
  if (!identity) {
    return `${PREFIX}${scope}`
  }
  // 两路 32 位散列合用，避免较短的凭证互相碰撞；crypto.subtle 在非 HTTPS 页面不可用
  let first = 0xdeadbeef
  let second = 0x41c6ce57
  for (let i = 0; i < identity.length; i++) {
    const charCode = identity.charCodeAt(i)
    first = Math.imul(first ^ charCode, 2654435761)
    second = Math.imul(second ^ charCode, 1597334677)
  }
  const hash = [first, second].map((value) => (value >>> 0).toString(36)).join('-')
  return `${PREFIX}${scope}:${hash}`
}

/** 解析草稿；已过期或内容损坏时返回 undefined */
function parseDraft(text: string | null): SurveyFillDraft | undefined {
  let draft: SurveyFillDraft | null
  try {
    draft = JSON.parse(text ?? 'null')
  } catch {
    return undefined
  }
  if (
    !draft ||
    typeof draft.clientAnswerId !== 'string' ||
    !draft.clientAnswerId ||
    !draft.answers ||
    typeof draft.answers !== 'object' ||
    Array.isArray(draft.answers) ||
    !Number.isFinite(draft.duration) ||
    !Number.isFinite(draft.savedAt)
  ) {
    return undefined
  }
  // 本机时间被回拨时，保存时间可能晚于当前时间
  return Math.abs(Date.now() - draft.savedAt) > MAX_AGE ? undefined : draft
}

/** 删除全部已过期或损坏的草稿 */
function removeInvalidDrafts() {
  const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
  for (const key of keys) {
    if (key?.startsWith(PREFIX) && !parseDraft(localStorage.getItem(key))) {
      localStorage.removeItem(key)
    }
  }
}

/** 读取草稿，同时清理过期和损坏的草稿；没有可用草稿时返回 undefined */
export function readDraft(key: string): SurveyFillDraft | undefined {
  try {
    removeInvalidDrafts()
    return parseDraft(localStorage.getItem(key))
  } catch {
    // 浏览器禁用存储时，按没有草稿处理
    return undefined
  }
}

/** 保存草稿，返回是否成功 */
export function writeDraft(key: string, draft: SurveyFillDraft): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(draft))
    return true
  } catch {
    // 浏览器禁用存储或空间不足时不影响填写
    return false
  }
}

/** 删除草稿 */
export function removeDraft(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // 浏览器禁用存储时没有草稿可删
  }
}

/** 生成提交标识：32 位十六进制；不用 randomUUID，它在非 HTTPS 页面不可用 */
export function createClientAnswerId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('')
}
