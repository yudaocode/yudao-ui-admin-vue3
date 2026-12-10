import request from '@/config/axios'

/** AI 语音分页 Request VO */
export interface AiSpeechPageReqVO extends PageParam {
  userId?: number // 用户编号
  platform?: string // 平台，参见 AiPlatformEnum 枚举
  status?: number // 状态，参见 AiSpeechStatusEnum 枚举
  inputText?: string // 朗读文本，模糊匹配
  createTime?: string[] // 创建时间
}

/** AI 语音合成 Request VO */
export interface AiSpeechGenerateReqVO {
  modelId: number // 模型编号
  inputText: string // 朗读文本，上限按模型（字符数或 GBK 字节），最多 10000 字符
  voice: string // 音色
  format: string // 音频格式
  speed?: number // 语速倍数，最多两位小数，为空时为 1
}

/** AI 语音 Response VO */
export interface AiSpeechRespVO {
  id: number // 编号
  userId: number // 用户编号
  userNickname?: string // 用户昵称（仅管理端）
  modelId: number // 模型编号
  platform: string // 平台，参见 AiPlatformEnum 枚举
  model: string // 模型标识
  inputText: string // 朗读文本
  voice: string // 音色
  format: string // 音频格式
  speed?: number // 语速倍数
  status: number // 状态，参见 AiSpeechStatusEnum 枚举
  audioUrl?: string // 音频地址
  audioSize?: number // 音频大小，单位：字节
  errorMessage?: string // 错误信息
  createTime: Date // 创建时间
  finishTime?: Date // 完成时间
}

/** 合成语音：返回语音编号，结果轮询【我的】语音获取 */
export const generateSpeech = async (data: AiSpeechGenerateReqVO) => {
  return await request.post<number>({ url: '/ai1/speech/generate', data })
}

/** 查询【我的】语音分页 */
export const getSpeechMyPage = async (params: PageParam) => {
  return await request.get<PageResult<AiSpeechRespVO[]>>({ url: '/ai1/speech/my-page', params })
}

/** 查询【我的】语音：生成中的会同步一次结果 */
export const getSpeechMy = async (id: number) => {
  return await request.get<AiSpeechRespVO>({ url: '/ai1/speech/get-my?id=' + id })
}

/** 删除【我的】语音 */
export const deleteSpeechMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/speech/delete-my?id=' + id })
}

/** 查询语音分页 */
export const getSpeechPage = async (params: AiSpeechPageReqVO) => {
  return await request.get<PageResult<AiSpeechRespVO[]>>({ url: '/ai1/speech/page', params })
}

/** 查询语音：不存在时返回空 */
export const getSpeech = async (id: number) => {
  return await request.get<AiSpeechRespVO | null>({ url: '/ai1/speech/get?id=' + id })
}

/** 删除语音 */
export const deleteSpeech = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/speech/delete?id=' + id })
}
