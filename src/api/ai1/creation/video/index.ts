import request from '@/config/axios'

/** AI 视频分页 Request VO */
export interface AiVideoPageReqVO extends PageParam {
  userId?: number // 用户编号
  type?: number // 创作类型，参见 AiVideoTypeEnum 枚举
  platform?: string // 平台
  status?: number // 状态，参见 AiVideoStatusEnum 枚举
  publicStatus?: boolean // 是否公开
  prompt?: string // 提示词，模糊匹配
  createTime?: string[] // 创建时间
}

/** AI 视频【我的】分页 Request VO */
export interface AiVideoMyPageReqVO extends PageParam {
  type?: number // 创作类型，参见 AiVideoTypeEnum 枚举
}

/** AI 视频公开作品分页 Request VO */
export interface AiVideoPublicPageReqVO extends PageParam {
  type?: number // 创作类型，参见 AiVideoTypeEnum 枚举
  prompt?: string // 提示词，模糊匹配
}

/** AI 视频其它生成参数：随机种子、水印、生成音频等，按模型开放，不支持的不传 */
export interface AiVideoOptions {
  size?: string // 尺寸（通义万相旧版文生）
  seed?: number // 随机种子
  watermark?: boolean // 是否添加水印
  generateAudio?: boolean // 是否生成音频
  cameraFixed?: boolean // 是否固定镜头（豆包 Seedance）
  negativePrompt?: string // 反向提示词（可灵、通义万相）
  promptExtend?: boolean // 是否自动优化提示词（通义万相、MiniMax 海螺）
  promptExpansionMode?: string // 提示词扩写模式（MiniMax-H3）
  quality?: string // 生成模式 std / pro（可灵旧版）
  shotType?: string // 镜头类型（通义万相）
  outputResolution?: number // 输出分辨率（即梦数字人）
}

/** AI 视频生成 Request VO */
export interface AiVideoGenerateReqVO {
  type: number // 创作类型，参见 AiVideoTypeEnum 枚举类
  mode?: string // 生成方式（视频生成），参见 AiVideoModeEnum 枚举类
  modelId: number // 模型编号
  prompt?: string // 提示词
  resolution?: string // 分辨率
  ratio?: string // 画面比例
  duration?: number // 时长（秒）
  options?: AiVideoOptions // 其它生成参数：随机种子、水印、生成音频等，按模型开放
  inputUrls?: Record<string, string[]> // 输入文件：键为角色（first_frame、last_frame、reference_image、reference_video、reference_audio、image、audio、video），值为文件地址
}

/** AI 视频修改 Request VO */
export interface AiVideoUpdateReqVO {
  id: number // 编号
  publicStatus: boolean // 是否公开
}

/** AI 视频 Response VO */
export interface AiVideoRespVO {
  id: number // 编号
  userId: number // 用户编号
  userNickname?: string // 用户昵称
  type: number // 创作类型，参见 AiVideoTypeEnum 枚举
  mode?: string // 生成方式，参见 AiVideoModeEnum 枚举
  platform: string // 平台
  modelId: number // 模型编号
  model: string // 模型标识
  providerId?: number // 模型供应商编号
  providerName?: string // 模型供应商名称（仅管理端）
  prompt?: string // 提示词
  resolution?: string // 分辨率
  ratio?: string // 画面比例
  duration?: number // 时长（秒）
  options?: AiVideoOptions // 其它生成参数
  inputUrls?: Record<string, string[]> // 输入文件（本人与管理端）
  status: number // 状态，参见 AiVideoStatusEnum 枚举
  progress?: number // 进度
  taskId?: string // 服务商任务编号
  errorMessage?: string // 错误信息
  finishTime?: Date // 完成时间
  videoUrl?: string // 视频地址
  coverUrl?: string // 封面地址
  publicStatus: boolean // 是否公开
  createTime: Date // 创建时间
}

/** 生成视频：视频生成、数字人口播、动作模仿，返回视频编号 */
export const generateVideo = async (data: AiVideoGenerateReqVO) => {
  return await request.post<number>({ url: '/ai1/video/generate', data })
}

/** 获得【我的】视频分页 */
export const getVideoMyPage = async (params: AiVideoMyPageReqVO) => {
  return await request.get<PageResult<AiVideoRespVO[]>>({ url: '/ai1/video/my-page', params })
}

/** 获得视频市场分页：同租户已公开、已完成的视频 */
export const getVideoMarketPage = async (params: AiVideoPublicPageReqVO) => {
  return await request.get<PageResult<AiVideoRespVO[]>>({ url: '/ai1/video/market-page', params })
}

/** 获得视频详情：本人的视频，或已公开、已完成的视频 */
export const getVideoDetail = async (id: number) => {
  return await request.get<AiVideoRespVO>({ url: '/ai1/video/get-detail?id=' + id })
}

/** 删除【我的】视频 */
export const deleteVideoMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/video/delete-my?id=' + id })
}

/** 获得视频分页 */
export const getVideoPage = async (params: AiVideoPageReqVO) => {
  return await request.get<PageResult<AiVideoRespVO[]>>({ url: '/ai1/video/page', params })
}

/** 获得视频：不存在（例如已删除）时返回空 */
export const getVideo = async (id: number) => {
  return await request.get<AiVideoRespVO | null>({ url: '/ai1/video/get?id=' + id })
}

/** 更新视频：目前只支持修改是否公开 */
export const updateVideo = async (data: AiVideoUpdateReqVO) => {
  return await request.put<boolean>({ url: '/ai1/video/update', data })
}

/** 删除视频 */
export const deleteVideo = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/video/delete?id=' + id })
}
