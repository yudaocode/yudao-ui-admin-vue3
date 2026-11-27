import type { SessionMessage } from '@/api/ai/session/message'

/** AI 会话页的消息 */
export interface AiSessionMessageItem extends SessionMessage {
  errorMessage?: string // 错误提示
  interrupted?: boolean // 是否已中断接收
}
// TODO @AI：要不要拿到 api 里？如果真的需要的话 ；