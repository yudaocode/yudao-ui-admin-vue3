import { getAccessToken } from '@/utils/auth'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { config } from '@/config/axios/config'
import request from '@/config/axios'

/** AI 思维导图分页 Request VO */
export interface AiMindMapPageReqVO extends PageParam {
  userId?: number // 用户编号
  prompt?: string // 生成内容提示
  createTime?: string[] // 创建时间
}

/** AI 思维导图生成 Request VO */
export interface AiMindMapGenerateReqVO {
  prompt: string // 思维导图内容提示
  modelId: number // 模型编号，必须为启用的对话模型
}

/** AI 思维导图生成 Response VO：流式单帧的 CommonResult.data */
export interface AiMindMapGenerateRespVO {
  id: number // 思维导图编号
  content: string // 本次生成的内容片段；仅携带用量的尾帧为空字符串
  inputTokens: number | null // 输入 Token，未知为空
  outputTokens: number | null // 输出 Token，未知为空
  totalTokens: number | null // 合计 Token，未知为空
}

/** AI 思维导图 Response VO */
export interface AiMindMapRespVO {
  id: number // 编号
  userId: number // 用户编号
  prompt: string // 生成内容提示
  generatedContent?: string // 生成的思维导图内容
  platform: string // 平台，参见 AiPlatformEnum 枚举
  model: string // 模型
  errorMessage?: string // 错误信息
  requestId?: string // 请求编号（本地 UUID）
  inputTokens?: number | null // 输入 Token 数，未知为空
  outputTokens?: number | null // 输出 Token 数，未知为空
  totalTokens?: number | null // 合计 Token 数，未知为空
  createTime: Date // 创建时间
}

/** 导图生成（流式） */
export const generateMindMap = ({
  data,
  onClose,
  onMessage,
  onError,
  ctrl
}: {
  data: AiMindMapGenerateReqVO
  onMessage?: (res: any) => void
  onError?: (...args: any[]) => void
  onClose?: (...args: any[]) => void
  ctrl: AbortController
}) => {
  const token = getAccessToken()
  return fetchEventSource(`${config.base_url}/ai1/mind-map/generate-stream`, {
    method: 'post',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    openWhenHidden: true,
    body: JSON.stringify(data),
    onmessage: onMessage,
    onerror: onError,
    onclose: onClose,
    signal: ctrl.signal
  })
}

/** 查询思维导图分页 */
export const getMindMapPage = async (params: AiMindMapPageReqVO) => {
  return await request.get<PageResult<AiMindMapRespVO[]>>({ url: `/ai1/mind-map/page`, params })
}

/** 删除思维导图 */
export const deleteMindMap = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/mind-map/delete?id=` + id })
}
