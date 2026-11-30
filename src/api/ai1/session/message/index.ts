import request from '@/config/axios'
import { EventStreamContentType, fetchEventSource } from '@microsoft/fetch-event-source'
import { getAccessToken, getTenantId } from '@/utils/auth'
import { config } from '@/config/axios/config'
import type { AiSessionMessageRoleEnum } from '@/views/ai1/utils/constants'

/** 消息片段的工具调用 */
export interface SessionMessageToolCall {
  name: string // 工具名称
  title?: string // 工具标题
  status: number // 状态：10 执行中；20 成功；30 失败；40 结果未知
  input?: Record<string, any> // 入参
  output?: string // 输出
  error?: string // 错误信息
  startTime?: number // 开始时间
  endTime?: number // 结束时间
}

/** 消息片段 */
export interface SessionMessagePart {
  id: string // 片段编号，如 p1
  type: string // 片段类型，参见 AiSessionMessagePartTypeEnum
  text?: string // 文本内容（text / reasoning）
  toolCall?: SessionMessageToolCall // 工具调用（tool）
  compaction?: Record<string, any> // 上下文压缩记录（compaction），仅上下文摘要消息有，界面不展示
}

/** 会话消息附件：非登记文件、签名失败或管理端查看时 url 为空 */
export interface SessionMessageAttachment {
  name: string // 文件名
  url?: string // 临时访问地址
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

/** AI 会话消息信息 */
export interface SessionMessage {
  id: number // 编号
  sessionId: number // 会话编号
  role: (typeof AiSessionMessageRoleEnum)[keyof typeof AiSessionMessageRoleEnum] // 角色 TODO @AI：使用 string；这里不要改噢；
  parts: SessionMessagePart[] // 消息片段
  status: number // 状态：0 生成中；1 完成；2 失败；3 已停止
  modelId?: number // 模型编号
  model?: string // 模型标识
  requestId?: string // 请求编号，对应请求日志
  inputTokens?: number // 输入 Token 数
  outputTokens?: number // 输出 Token 数
  totalTokens?: number // 总 Token 数
  attachments?: SessionMessageAttachment[] // 附件：文件名 + 临时访问地址
  chunks?: SessionMessageChunk[] // 知识库引用
  webSearchPages?: SessionMessageWebPage[] // 联网搜索结果
  createTime: Date // 创建时间
}

/** AI 会话消息 SSE 事件 */
export interface SessionStreamEvent {
  event: string // 事件类型，stream/delta/part/refs/usage/compaction/ping/done/error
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
      // 校验、权限等错误可能返回 JSON，交给现有 error 事件展示并终止断线重试
      let errorMessage = response.ok
        ? '会话响应格式异常，请稍后重试'
        : `会话请求失败（HTTP ${response.status}），请稍后重试`
      try {
        const result = await response.json()
        if (typeof result?.msg === 'string' && result.msg.trim()) {
          errorMessage = result.msg
        }
      } catch {}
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

// 进行中的停止请求，key 为会话编号；停止按会话定位生成中的消息，迟到的请求会停掉同会话的下一条回复
const pendingStops = new Map<number, Promise<unknown>>()

// AI 会话消息 API
export const SessionMessageApi = {
  // 获得【我的】会话消息列表
  getSessionMessageMyList: async (sessionId: number): Promise<SessionMessage[]> => {
    return await request.get({ url: `/ai1/session/message/my-list?sessionId=` + sessionId })
  },

  // 获得会话消息列表（管理端）
  getSessionMessageList: async (sessionId: number): Promise<SessionMessage[]> => {
    return await request.get({ url: `/ai1/session/message/list?sessionId=` + sessionId })
  },

  // 获得会话消息分页（管理端）
  getSessionMessagePage: async (params: { sessionId: number } & PageParam) => {
    return await request.get({ url: `/ai1/session/message/page`, params })
  },

  // 停止【我的】会话中正在生成的消息
  stopSessionMessageMy: async (sessionId: number) => {
    // silent：失败原因交给调用方提示一次，例如“正在整理上下文，暂时不能停止”，避免拦截器与调用方各提示一条
    const promise = request.post({
      url: `/ai1/session/message/stop-my?sessionId=` + sessionId,
      silent: true
    })
    // 与同会话之前的停止请求合并等待，结束后才允许发送
    const settled = Promise.all([pendingStops.get(sessionId), promise.catch(() => {})])
    pendingStops.set(sessionId, settled)
    settled.then(() => {
      if (pendingStops.get(sessionId) === settled) {
        pendingStops.delete(sessionId)
      }
    })
    return await promise
  },

  // 发送消息（流式）；为什么不用 axios 呢？因为它不支持 SSE 调用
  sendSessionMessageStream: async (
    data: {
      sessionId: number
      content: string
      webSearch?: boolean
      attachmentUrls?: string[]
      reasoningLevel?: string
    },
    controller: AbortController,
    handlers: SessionStreamHandlers
  ) => {
    // 先等同会话的停止请求全部结束（含等待期间新发起的），避免它们停掉这条新回复
    while (pendingStops.has(data.sessionId)) {
      await pendingStops.get(data.sessionId)
    }
    if (controller.signal.aborted) {
      return
    }
    return await openSessionStream(`/ai1/session/message/send-stream`, data, controller, handlers)
  },

  // 续传消息（流式）
  resumeSessionMessageStream: (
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
      `/ai1/session/message/resume-stream?${params.toString()}`,
      undefined,
      controller,
      handlers
    )
  }
}
