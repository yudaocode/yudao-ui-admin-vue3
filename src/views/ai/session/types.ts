import type { SessionMessage } from '@/api/ai/session/message'

/** 来源类型：网页、知识引用 */
export type SessionSourceType = 'web' | 'knowledge'

/** AI 会话页的消息：在接口返回的消息上，补充页面接收流时的临时状态 */
// TODO DONE @AI：要不要拿到 api 里？（不拿：errorMessage、interrupted 是页面接收 SSE 时产生的临时状态，后端 AiSessionMessageRespVO 没有这两个字段，放进 API 类型会被误认为接口字段）
// TODO @AI：那拿到 utils 里噶；
export interface AiSessionMessageItem extends SessionMessage {
  errorMessage?: string // 错误提示：来自 SSE 的 error 事件，不落库
  interrupted?: boolean // 是否已中断接收：切换会话、断线时标记，服务端可能仍在生成
}
