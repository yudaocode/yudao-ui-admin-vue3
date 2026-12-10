import { fetchEventSource } from '@microsoft/fetch-event-source'

import { getAccessToken } from '@/utils/auth'
import { config } from '@/config/axios/config'
import request from '@/config/axios'

/** AI 写作分页 Request VO */
export interface AiWritePageReqVO extends PageParam {
  userId?: number // 用户编号
  type?: number // 写作类型，参见 AiWriteTypeEnum 枚举
  platform?: string // 平台，参见 AiPlatformEnum 枚举
  createTime?: string[] // 创建时间
}

/** AI 写作场景参数：只在部分场景使用，服务端只保存本场景的键 */
export interface AiWriteSceneParams {
  period?: string // 周期（周报）
  role?: string // 岗位 / 团队（周报）
  audience?: string // 目标受众（小红书）
  style?: string // 风格（小红书）
  emoji?: boolean // 是否使用 emoji（小红书）
  tagCount?: number // 话题标签数（小红书）
  mode?: string // 处理方式（润色 / 改写）
  sourceLanguage?: number // 源语言，1 表示自动检测（翻译，字典 ai1_write_language）
  targetLanguage?: number // 目标语言（翻译，字典 ai1_write_language）
  domain?: string // 领域（翻译）
  preserveFormat?: boolean // 是否保留格式（换行、列表、Markdown、代码、链接）（翻译）
}

/** AI 写作生成 Request VO */
export interface AiWriteGenerateReqVO {
  type: number // 写作场景，参见 AiWriteTypeEnum 枚举
  modelId: number // 模型编号，必须是启用的对话模型
  prompt?: string // 写作主题 / 要求 / 回复要点 / 补充说明（按场景）
  originalContent?: string // 原文 / 本周完成事项（按场景）
  length?: number // 长度，参见 ai1_write_length 字典
  format?: number // 格式，参见 ai1_write_format 字典
  tone?: number // 语气，参见 ai1_write_tone 字典
  language?: number // 输出语言，参见 ai1_write_language 字典
  sceneParams?: AiWriteSceneParams // 场景参数（周报、小红书、润色 / 改写、文本翻译使用）
}

/** AI 写作生成 Response VO：流式单帧的 CommonResult.data */
export interface AiWriteGenerateRespVO {
  id: number // 写作编号
  content: string // 本次生成的内容片段；仅携带用量的尾帧为空字符串
  inputTokens: number | null // 输入 Token，未知为空
  outputTokens: number | null // 输出 Token，未知为空
  totalTokens: number | null // 合计 Token，未知为空
}

/** AI 写作 Response VO */
export interface AiWriteRespVO {
  id: number // 编号
  userId: number // 用户编号
  type?: number // 写作类型，参见 AiWriteTypeEnum 枚举
  platform: string // 平台，参见 AiPlatformEnum 枚举
  model: string // 模型
  prompt: string // 生成内容提示
  generatedContent?: string // 生成的内容
  originalContent?: string // 原文
  length?: number // 长度提示词，参见 ai1_write_length 字典
  format?: number // 格式提示词，参见 ai1_write_format 字典
  tone?: number // 语气提示词，参见 ai1_write_tone 字典
  language?: number // 语言提示词，参见 ai1_write_language 字典
  sceneParams?: AiWriteSceneParams | null // 场景参数，旧记录为空
  errorMessage?: string // 错误信息
  requestId?: string // 请求编号
  inputTokens?: number | null // 输入 Token 数，未知为空
  outputTokens?: number | null // 输出 Token 数，未知为空
  totalTokens?: number | null // 合计 Token 数，未知为空
  createTime: Date // 创建时间
}

/** 写作生成（流式） */
export const writeStream = ({
  data,
  onClose,
  onMessage,
  onError,
  ctrl
}: {
  data: AiWriteGenerateReqVO
  onMessage?: (res: any) => void
  onError?: (...args: any[]) => void
  onClose?: (...args: any[]) => void
  ctrl: AbortController
}) => {
  const token = getAccessToken()
  return fetchEventSource(`${config.base_url}/ai1/write/generate-stream`, {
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

/** 查询写作分页 */
export const getWritePage = async (params: AiWritePageReqVO) => {
  return await request.get<PageResult<AiWriteRespVO[]>>({ url: `/ai1/write/page`, params })
}

/** 删除写作 */
export const deleteWrite = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/write/delete`, params: { id } })
}
