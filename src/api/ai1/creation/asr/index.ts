import request from '@/config/axios'

/** AI 语音识别分页 Request VO */
export interface AiAsrPageReqVO extends PageParam {
  userId?: number // 用户编号
  platform?: string // 平台，参见 AiPlatformEnum 枚举
  status?: number // 识别状态，参见 AiAsrStatusEnum 枚举
  fileName?: string // 音频文件名，模糊匹配
  createTime?: string[] // 创建时间
}

/** AI 语音识别 Request VO */
export interface AiAsrRecognizeReqVO {
  modelId: number // 模型编号
  fileUrl: string // 音频文件地址，先上传到文件服务
}

/** AI 语音识别 Response VO */
export interface AiAsrRespVO {
  id: number // 编号
  userId: number // 用户编号
  userNickname?: string // 用户昵称（仅管理端）
  modelId: number // 模型编号
  modelName?: string // 模型名字
  platform: string // 平台，参见 AiPlatformEnum 枚举
  model?: string // 模型标识
  fileName: string // 音频文件名
  audioUrl: string // 音频地址
  status: number // 识别状态，参见 AiAsrStatusEnum 枚举
  originalText?: string | null // 识别出的原文
  errorMessage?: string // 失败原因
  duration?: number // 识别耗时，单位：毫秒
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

const RECOGNIZE_TIMEOUT = 2 * 60 * 1000 // 同步识别，超时时间放宽到 2 分钟

/** 识别音频中的语音：音频先上传到文件服务，同步返回识别记录，成功、失败都会新增一条记录 */
export const recognizeAsr = async (data: AiAsrRecognizeReqVO) => {
  return await request.post<AiAsrRespVO>({
    url: '/ai1/asr/recognize',
    data,
    timeout: RECOGNIZE_TIMEOUT
  })
}

/** 查询【我的】识别记录分页 */
export const getAsrMyPage = async (params: PageParam) => {
  return await request.get<PageResult<AiAsrRespVO[]>>({ url: '/ai1/asr/my-page', params })
}

/** 查询【我的】识别记录 */
export const getAsrMy = async (id: number) => {
  return await request.get<AiAsrRespVO>({ url: '/ai1/asr/get-my?id=' + id })
}

/** 删除【我的】识别记录 */
export const deleteAsrMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/asr/delete-my?id=' + id })
}

/** 查询识别记录分页 */
export const getAsrPage = async (params: AiAsrPageReqVO) => {
  return await request.get<PageResult<AiAsrRespVO[]>>({ url: '/ai1/asr/page', params })
}

/** 查询识别记录：不存在时返回空 */
export const getAsr = async (id: number) => {
  return await request.get<AiAsrRespVO | null>({ url: '/ai1/asr/get?id=' + id })
}

/** 删除识别记录 */
export const deleteAsr = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/asr/delete?id=' + id })
}
