/**
 * AI 会话：会话页消息类型，消息正文、网页来源用的工具方法
 */
import type { InjectionKey, Ref } from 'vue'
import type {
  AiSessionMessageRespVO,
  SessionMessageAsk,
  SessionMessageSubAgent,
  SessionMessageWebPage
} from '@/api/ai/session/message'

import {
  DICT_TYPE,
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum
} from '@/utils/constants'
import { getDictObj } from '@/utils/dict'

/**
 * 根会话页面提供的会话更新：子会话抽屉不建连接，按它回读
 *
 * version：页面每收到一次子 Agent 结束或会话更新加一；viewers：打开着的子会话抽屉数，大于 0 时页面空闲也跟随会话
 */
export const AI_SESSION_UPDATE_KEY: InjectionKey<{ version: Ref<number>; viewers: Ref<number> }> =
  Symbol('AiSessionUpdate')

/** 会话页向工具分块注入「是否展示工具调用的入参与结果」（Agent 的 showToolProcess）；没有注入时按展示 */
export const AI_SHOW_TOOL_PROCESS_KEY: InjectionKey<Readonly<Ref<boolean>>> =
  Symbol('AiShowToolProcess')

/** AI 会话页的消息：在接口返回的消息上，补充页面接收流时的临时状态 */
export interface AiSessionMessageItem extends AiSessionMessageRespVO {
  errorMessage?: string // 错误提示：来自 SSE 的 error 事件，不落库
  interrupted?: boolean // 是否已中断接收：切换会话、断线时标记，服务端可能仍在生成
  compacting?: boolean // 是否正在整理上下文：来自 SSE 的 compaction 事件，不落库
}

/** 是否为用户消息 */
export function isSessionUserMessage(message: Pick<AiSessionMessageRespVO, 'role'>): boolean {
  return message.role === AiSessionMessageRoleEnum.USER
}

/** 是否为上下文摘要消息 */
export function isSessionSummaryMessage(message: Pick<AiSessionMessageRespVO, 'role'>): boolean {
  return message.role === AiSessionMessageRoleEnum.SUMMARY
}

/** 获得会话消息的正文：只拼接正文片段，不含思考、工具 */
export function getSessionMessageText(message: Pick<AiSessionMessageRespVO, 'parts'>): string {
  return (message.parts || [])
    .filter((part) => part.type === AiSessionMessagePartTypeEnum.TEXT)
    .map((part) => part.text)
    .join('')
}

/** 获得会话消息中 ask_question 的提问：取第一个带提问的工具片段 */
export function getSessionMessageAsk(
  message: Pick<AiSessionMessageRespVO, 'parts'>
): SessionMessageAsk | undefined {
  return (message.parts || []).find((part) => part.toolCall?.ask)?.toolCall?.ask
}

/** 获得会话消息状态的展示：名称与颜色按字典 ai_session_message_status；字典里没有时为空 */
export function getSessionMessageStatusInfo(status?: number) {
  const dict = status != null ? getDictObj(DICT_TYPE.AI_SESSION_MESSAGE_STATUS, status) : undefined
  if (!dict) {
    return undefined
  }
  const color =
    dict.colorType && dict.colorType + '' !== 'default'
      ? `var(--el-color-${dict.colorType})`
      : undefined
  return {
    label: dict.label,
    color
  }
}

/** 获得会话消息中 call_agent 的子会话 */
export function getSessionSubAgents(
  message: Pick<AiSessionMessageRespVO, 'parts'>
): SessionMessageSubAgent[] {
  return (message.parts || [])
    .map((part) => part.toolCall?.subAgent)
    .filter((subAgent): subAgent is SessionMessageSubAgent => !!subAgent)
}

/** 获得会话消息去重后的网页：按非空链接去重，保留首次出现的；没有链接但有标题或摘要的结果逐条保留 */
export function getSessionWebPages(pages?: SessionMessageWebPage[]) {
  const urls = new Set<string>()
  return (pages || []).filter((page) => {
    const url = (page.url || '').trim()
    if (!url) {
      return !!(page.title || page.name || page.summary || page.snippet)
    }
    if (urls.has(url)) {
      return false
    }
    urls.add(url)
    return true
  })
}
