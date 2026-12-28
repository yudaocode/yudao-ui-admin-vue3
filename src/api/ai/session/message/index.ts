import type { AiSessionMessageRoleEnum } from '@/utils/constants'

import { EventStreamContentType, fetchEventSource } from '@microsoft/fetch-event-source'

import request from '@/config/axios'
import { getAccessToken, getTenantId } from '@/utils/auth'
import { config } from '@/config/axios/config'

/** 消息片段的工具调用 */
export interface SessionMessageToolCall {
  name: string // 工具名称
  title?: string // 工具标题
  status: number // 状态，参见 AiSessionMessageToolStatusEnum 枚举
  input?: Record<string, any> // 入参
  output?: string // 输出
  error?: string // 错误信息
  startTime?: number // 开始时间
  endTime?: number // 结束时间
  confirmStatus?: number // 确认状态，只有调用前需要用户确认的工具才有，参见 AiSessionMessageToolConfirmStatusEnum 枚举
  ask?: SessionMessageAsk // 提问，仅 ask_question 有；调用前需要用户确认的工具也有（confirm 为 true，没有题目）
  // TODO @AI：新的话，是不是要改成 tasks，相关的都要改下噢；
  todos?: SessionMessageTodo[] // 任务清单快照，仅 todo_write 有
  subAgent?: SessionMessageSubAgent // 子会话，仅 call_agent 有
}

/** call_agent 的子会话：状态与 Token 在读取消息列表时补齐 */
export interface SessionMessageSubAgent {
  sessionId: number // 子会话编号
  messageId: number // 子会话的助手消息编号
  agentId?: number // 子 Agent 编号
  agentName?: string // 子 Agent 名称
  background?: boolean // 是否后台执行
  status?: number // 子会话助手消息的状态，参见 AiSessionMessageStatusEnum 枚举
  totalTokens?: number // 子会话消耗的 Token 数
}

/** 后台子 Agent 的结束通知 */
export interface SessionMessageNotice {
  sessionId: number // 子会话编号
  messageId: number // 子会话的助手消息编号
  toolCallId?: string // 发起 call_agent 的工具调用编号
  agentId?: number // 子 Agent 编号
  agentName?: string // 子 Agent 名称
  description?: string // 任务描述
  status?: number // 子会话助手消息的终态，参见 AiSessionMessageStatusEnum 枚举
  text?: string // 返回给模型的结果
}

/** ask_question 的选项 */
export interface SessionMessageAskOption {
  label: string // 选项文字
  description?: string // 选项说明
}

/** ask_question 的问题 */
export interface SessionMessageAskQuestion {
  question: string // 问题
  header?: string // 简短标签
  options: SessionMessageAskOption[] // 选项
  multiSelect?: boolean // 是否多选
}

/** ask_question 的单题回答 */
export interface SessionMessageAskAnswer {
  options?: string[] // 选中的选项文字
  text?: string // 自定义回答
  skipped?: boolean // 是否明确跳过本题
}

/** ask_question 的提问 */
export interface SessionMessageAsk {
  toolCallId: string // 工具调用编号，回答时回传
  toolName?: string // 工具名
  questions?: SessionMessageAskQuestion[] // 问题；工具调用确认没有
  answers?: SessionMessageAskAnswer[] // 回答：为空时待回答，非空时已回答
  answerTime?: number // 回答、确认时间
  continuationMessageId?: number // 续接的助手消息编号
  confirm?: boolean // 是否为工具调用前的用户确认
  approved?: boolean // 用户的决定：为空时待确认，true 已允许，false 已拒绝
}

/** todo_write 的任务项 */
export interface SessionMessageTodo {
  content: string // 事项
  activeForm?: string // 进行中的描述
  status: string // 状态，参见 AiSessionMessageTodoStatusEnum 枚举
}

/** 消息片段 */
export interface SessionMessagePart {
  id: string // 片段编号，如 p1
  type: string // 片段类型，参见 AiSessionMessagePartTypeEnum 枚举
  text?: string // 文本内容（text / reasoning）
  toolCall?: SessionMessageToolCall // 工具调用（tool）
  compaction?: Record<string, any> // 上下文压缩记录（compaction），仅上下文摘要消息有，界面不展示
  notice?: SessionMessageNotice // 后台子 Agent 的结束通知（notice）
}

/** 知识库引用分块 */
export interface SessionMessageChunk {
  id?: number // 分块编号
  documentId?: number // 文档编号
  documentName?: string // 文档名称
  knowledgeId?: number // 知识库编号
  content?: string // 内容
  [key: string]: any
}

/** 联网搜索结果 */
export interface SessionMessageWebPage {
  name?: string // 标题
  icon?: string // 图标
  title?: string // 标题
  url?: string // 链接
  snippet?: string // 摘要
  summary?: string // 总结
  [key: string]: any
}

/** AI 会话消息 Response VO */
export interface AiSessionMessageRespVO {
  id: number // 编号；助手消息的编号同时作为续传的结果流标识
  sessionId: number // 会话编号
  role: (typeof AiSessionMessageRoleEnum)[keyof typeof AiSessionMessageRoleEnum] // 角色 TODO @AI：使用 string；这里不要改噢；
  parts: SessionMessagePart[] // 消息片段
  status: number // 状态，参见 AiSessionMessageStatusEnum 枚举
  modelId?: number // 实际使用的模型编号
  model?: string // 实际使用的模型标识
  requestId?: string // 请求编号，对应请求日志
  inputTokens?: number // 输入 Token 数
  outputTokens?: number // 输出 Token 数
  totalTokens?: number // 合计 Token 数
  attachments?: {
    name: string // 文件名
    url?: string // 访问地址，可能为空
  }[] // 附件，仅用户消息
  chunks?: SessionMessageChunk[] // 知识库引用
  webSearchPages?: SessionMessageWebPage[] // 联网搜索结果
  createTime: Date // 创建时间
}

/** AI 会话消息分页 Request VO */
export interface AiSessionMessagePageReqVO extends PageParam {
  sessionId: number // 会话编号
}

/** AI 会话消息发送 Request VO */
export interface AiSessionMessageSendReqVO {
  sessionId: number // 会话编号
  content: string // 提问内容
  webSearch?: boolean // 本轮是否提供联网搜索，默认关闭
  attachmentUrls?: string[] // 附件地址数组
  reasoningLevel?: string // 本轮思考档位，为空时使用模型默认档位
}

/** AI 会话消息回答提问 Request VO */
export interface AiSessionMessageAnswerReqVO {
  messageId: number // 提问所在的助手消息编号
  toolCallId: string // 提问的工具调用编号
  answers: {
    options?: string[] // 选中的选项文字
    text?: string // 自定义回答
    skipped?: boolean // 是否跳过本题
  }[] // 回答，与问题一一对应；跳过的题传 skipped 为 true
}

/** AI 会话消息确认工具调用 Request VO */
export interface AiSessionMessageToolConfirmReqVO {
  messageId: number // 工具调用所在的助手消息编号
  partId: string // 待确认的工具调用片段编号
  approved: boolean // 是否允许执行：true 允许，false 拒绝
}

/** AI 会话消息 SSE 事件 */
export interface SessionStreamEvent {
  event: string // 事件类型，参见 AiSessionStreamEventEnum 枚举
  data: any // 事件数据（JSON 解析后的结果）
  id?: string // 事件编号，断线后携带它续传
}

/** AI 会话消息 SSE 回调 */
export interface SessionStreamHandlers {
  onEvent: (event: SessionStreamEvent) => void // 收到事件
  onError: (error: any) => void // 请求失败
  onClose: () => void // 连接关闭
}

/** 打开 SSE 连接：携带登录令牌与租户编号 */
// TODO @AI：哪些是不是应该在 vue 页面里处理？（先讨论下：主要希望 sse 的调用，风格更统一点；）
const openSessionStream = (
  url: string,
  body: object | undefined,
  controller: AbortController,
  handlers: SessionStreamHandlers
) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getAccessToken()}`
  }
  const tenantId = getTenantId()
  if (import.meta.env.VITE_APP_TENANT_ENABLE === 'true' && tenantId) {
    headers['tenant-id'] = String(tenantId)
  }
  return fetchEventSource(`${config.base_url}${url}`, {
    method: 'post',
    headers,
    openWhenHidden: true,
    body: body ? JSON.stringify(body) : undefined,
    signal: controller.signal,
    onopen: async (response) => {
      if (
        response.ok &&
        response.headers.get('content-type')?.toLowerCase().startsWith(EventStreamContentType)
      ) {
        return
      }
      // 网关、服务暂不可用（5xx）：与网络错误一样只抛出，由调用方按断线续传，不当作生成终态
      if (response.status >= 500) {
        throw new Error(`会话请求失败（HTTP ${response.status}）`)
      }
      // 校验、权限等错误可能返回 JSON，交给现有 error 事件展示并终止断线重试
      const defaultMessage = response.ok
        ? '会话响应格式异常，请稍后重试'
        : `会话请求失败（HTTP ${response.status}），请稍后重试`
      let errorMessage: string
      try {
        const result = await response.json()
        errorMessage =
          typeof result?.msg === 'string' && result.msg.trim() ? result.msg : defaultMessage
      } catch {
        // 响应体不是 JSON（如网关返回的 HTML 错误页）时使用默认提示
        errorMessage = defaultMessage
      }
      handlers.onEvent({ event: 'error', data: errorMessage })
      throw new Error(errorMessage)
    },
    onmessage: (message) => {
      // data 一律是 JSON 字符串；解析失败时按原文处理
      let data: any = ''
      if (message.data) {
        try {
          data = JSON.parse(message.data)
        } catch {
          data = message.data
        }
      }
      handlers.onEvent({
        event: message.event,
        data,
        id: message.id || undefined
      })
    },
    onerror: handlers.onError,
    onclose: handlers.onClose
  })
}

/** 查询【我的】会话消息列表 */
export const getSessionMessageMyList = async (sessionId: number) => {
  return await request.get<AiSessionMessageRespVO[]>({
    url: '/ai/session/message/my-list?sessionId=' + sessionId
  })
}

/** 查询会话消息列表 */
export const getSessionMessageList = async (sessionId: number) => {
  return await request.get<AiSessionMessageRespVO[]>({
    url: '/ai/session/message/list?sessionId=' + sessionId
  })
}

/** 查询会话消息分页 */
export const getSessionMessagePage = async (params: AiSessionMessagePageReqVO) => {
  return await request.get<PageResult<AiSessionMessageRespVO>>({
    url: '/ai/session/message/page',
    params
  })
}

/** 停止【我的】会话生成：指定助手消息，只停止这一条，迟到的请求不会停掉之后的新一轮 */
export const stopSessionMessageMy = async (messageId: number) => {
  // silent：失败原因交给调用方提示一次，例如“正在整理上下文，暂时不能停止”，避免拦截器与调用方各提示一条
  return await request.post<boolean>({
    url: '/ai/session/message/stop-my?messageId=' + messageId,
    silent: true
  })
}

/** 确认工具调用：允许或拒绝助手消息里待确认的工具，返回续接占位的助手消息编号，按它续传接收流式结果 */
export const confirmSessionMessageTool = async (
  data: AiSessionMessageToolConfirmReqVO,
  silent = false
) => {
  return await request.post<number>({ url: '/ai/session/message/confirm-tool', data, silent })
}

/** 发送消息（流式） */
export const sendSessionMessageStream = async (
  data: AiSessionMessageSendReqVO,
  controller: AbortController,
  handlers: SessionStreamHandlers
) => {
  if (controller.signal.aborted) {
    return
  }
  return await openSessionStream(`/ai/session/message/send-stream`, data, controller, handlers)
}

/**
 * 回答提问
 *
 * @param data 回答内容，可逐题跳过
 * @param silent 为 true 时请求错误不弹提示，由调用方处理
 * @returns 续接的助手消息编号，按它续传接收流式结果；重复提交返回原来的编号
 */
export const answerSessionMessage = async (data: AiSessionMessageAnswerReqVO, silent = false) => {
  return await request.post<number>({ url: '/ai/session/message/answer', data, silent })
}

/** 续传消息（流式）：根会话的消息同发送消息，结束后仍有后台子 Agent、或可能自动续轮时不关闭，同一连接继续接收之后的新回复 */
export const resumeSessionMessageStream = (
  messageId: number,
  lastEventId: string | undefined,
  controller: AbortController,
  handlers: SessionStreamHandlers
) => {
  const params = new URLSearchParams({ messageId: String(messageId) })
  if (lastEventId) {
    params.set('lastEventId', lastEventId)
  }
  return openSessionStream(
    `/ai/session/message/resume-stream?${params.toString()}`,
    undefined,
    controller,
    handlers
  )
}
