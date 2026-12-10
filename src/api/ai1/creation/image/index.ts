import request from '@/config/axios'

/** AI 绘画分页 Request VO */
export interface AiImagePageReqVO extends PageParam {
  userId?: number // 用户编号
  platform?: string // 平台，参见 AiPlatformEnum 枚举
  mode?: number // 生成方式，参见 AiImageModeEnum 枚举
  prompt?: string // 提示词
  status?: number // 绘画状态，参见 AiImageStatusEnum 枚举
  publicStatus?: boolean // 是否发布
  createTime?: string[] // 创建时间
}

/** AI 绘画公开的分页 Request VO */
export type AiImagePublicPageReqVO = PageParam

/** AI 绘画输入图片 */
export interface AiImageInputImage {
  role: string // 角色，参见 AiImageInputRoleEnum 枚举
  url: string // 图片地址
}

/** AI 绘画通用模型的绘制参数：只用于 OpenAI、通义、硅基、Stability 等通用模型 */
export interface AiImageOptions {
  quality?: string // 画质：OpenAI quality
  aspectRatio?: string // 用户所选比例：只用于回填，不发给上游
  seed?: number // 随机种子：硅基 seed；Stability seed
  steps?: number // 推理步数：硅基 num_inference_steps；Stability steps
  cfgScale?: number // 引导系数：硅基 guidance_scale；Stability cfg_scale
  sampler?: string // 采样器：Stability sampler
  stylePreset?: string // 风格预设：Stability style_preset
  clipGuidancePreset?: string // CLIP 引导：Stability clip_guidance_preset
}

/** AI 绘画 Midjourney 按钮 */
export interface AiImageMidjourneyButton {
  customId: string // MJ::JOB::upsample::1::85a4b4c1-8835-46c5-a15c-aea34fad1862 动作标识
  emoji: string // 图标 emoji
  label: string // Make Variations 文本
  type?: string // 类型
  style: number | string // 样式: 2（Primary）、3（Green）
}

/** AI 绘画 Midjourney 的绘制参数 */
export interface AiImageMidjourneyOptions {
  version?: string // 版本参数，例如说 --v 7、--niji 6
  aspectRatio?: string // 比例：--ar
  quality?: number // 画质：--q
  stylize?: number // 风格化：--s
  chaos?: number // 创意度：--c
  seed?: number // 随机种子：--seed；为空表示随机
  tile?: boolean // 平铺：--tile
  raw?: boolean // RAW：--raw
  hd?: boolean // HD：--hd
  imageWeight?: number // 图片权重：--iw
  characterWeight?: number // 角色权重：--cw
  styleWeight?: number // 风格权重：--sw
  styleVersion?: number // 风格版本：--sv
  dimensions?: string // 融图尺寸：PORTRAIT / SQUARE / LANDSCAPE
  customId?: string // 执行的按钮：按钮动作、局部重绘
  finalPrompt?: string // 实际提交的完整提示词
  buttons?: AiImageMidjourneyButton[] // 中转返回的按钮
  actionLabel?: string // 按钮动作的名称，例如说 U2、V3
  providerStatus?: string // 中转的任务状态，例如说 SUBMITTED、IN_PROGRESS、MODAL
  modalProtocol?: string // 局部重绘的中转流程（提交时的快照）
}

/** AI 绘画 Seedream 的绘制参数 */
export interface AiImageSeedreamOptions {
  size?: string // 尺寸档位，例如说 2K
  optimizePromptMode?: string // 提示词优化模式，例如说 standard
  watermark?: boolean // 是否添加水印
  resultSize?: string // 结果图片的尺寸，例如说 2048x2048
  usage?: Record<string, any> // 用量
  errorCode?: string // 上游错误码
}

/** AI 绘画 Request VO */
export interface AiImageDrawReqVO {
  modelId: number // 模型编号
  prompt: string // 提示词
  negativePrompt?: string // 不希望出现的内容
  referenceImageUrls?: string[] // 参考图地址数组
  width?: number // 图片宽度
  height?: number // 图片高度
  sizeLevel?: string // 尺寸档位（Seedream）
  aspectRatio?: string // 比例（只用于回填）
  quality?: string // 画质（OpenAI）
  seed?: number // 随机种子（硅基、Stability）
  steps?: number // 推理步数（硅基、Stability）
  cfgScale?: number // 引导系数（硅基 guidance_scale、Stability cfg_scale）
  sampler?: string // 采样器（Stability）
  stylePreset?: string // 风格预设（Stability）
  clipGuidancePreset?: string // CLIP 引导（Stability）
}

/** AI 绘画修改 Request VO */
export interface AiImageUpdateReqVO {
  id: number // 编号
  publicStatus: boolean // 是否发布
}

/** AI 绘画生成（Midjourney 文生图、图生图、一致性） Request VO */
export interface AiMidjourneyImagineReqVO {
  modelId: number // 模型编号
  mode: number // 生成方式，参见 AiImageModeEnum 枚举，只支持文生图、图生图、一致性
  prompt: string // 提示词
  negativePrompt?: string // 不希望出现的内容（拼接为 --no）
  version: string // 版本参数
  aspectRatio: string // 比例
  quality?: number // 画质 --q
  stylize?: number // 风格化 --s
  chaos?: number // 创意度 --c
  seed?: number // 随机种子 --seed，-1 表示随机
  tile?: boolean // 平铺 --tile
  raw?: boolean // RAW --raw
  hd?: boolean // HD --hd
  referenceImageUrls?: string[] // 参考图地址数组（图生图 1-5 张）
  imageWeight?: number // 图片权重 --iw
  crefUrl?: string // 角色参考图地址 --cref
  characterWeight?: number // 角色权重 --cw
  srefUrl?: string // 风格参考图地址 --sref
  styleWeight?: number // 风格权重 --sw
  styleVersion?: number // 风格版本 --sv
}

/** AI 绘画融图（Midjourney） Request VO */
export interface AiMidjourneyBlendReqVO {
  modelId: number // 模型编号
  imageUrls: string[] // 融图图片地址数组（2-5 张）
  dimensions: string // 融图尺寸：PORTRAIT、SQUARE、LANDSCAPE
}

/** AI 绘画换脸（Midjourney） Request VO */
export interface AiMidjourneySwapFaceReqVO {
  modelId: number // 模型编号
  sourceUrl: string // 来源脸图片地址
  targetUrl: string // 目标图片地址
}

/** AI 绘图操作（Midjourney） Request VO */
export interface AiMidjourneyActionReqVO {
  id: number // 图片编号
  customId: string // 操作按钮编号
}

/** AI 绘画局部重绘（Midjourney） Request VO */
export interface AiMidjourneyModalReqVO {
  id: number // 来源图片编号
  prompt: string // 重绘提示词
  maskUrl: string // 蒙版图片地址（黑底，白色为重绘区域）
}

/** AI 绘画 Response VO */
export interface AiImageRespVO {
  id: number // 编号
  userId?: number // 用户编号；图片市场不返回
  platform: string // 平台，参见 AiPlatformEnum 枚举
  mode: number // 生成方式，参见 AiImageModeEnum 枚举
  modelId?: number // 模型编号
  model: string // 模型
  providerId?: number // 模型供应商编号；图片市场不返回
  prompt: string // 提示词
  negativePrompt?: string // 不希望出现的内容
  inputImages?: AiImageInputImage[] // 输入图片
  width?: number // 图片宽度
  height?: number // 图片高度
  status: number // 绘画状态，参见 AiImageStatusEnum 枚举
  progress: number // 进度
  publicStatus: boolean // 是否发布
  picUrl?: string // 图片地址
  errorMessage?: string // 绘画错误信息；图片市场不返回
  options?: AiImageOptions // 通用模型的绘制参数
  midjourneyOptions?: AiImageMidjourneyOptions // Midjourney 的绘制参数
  seedreamOptions?: AiImageSeedreamOptions // Seedream 的绘制参数
  taskId?: string // 上游任务编号；图片市场不返回
  parentId?: number // 来源记录编号
  finishTime?: Date // 完成时间
  createTime: Date // 创建时间
  children?: AiImageRespVO[] // 派生记录（按钮动作、局部重绘生成的子任务）；只在详情返回
}

/** 查询【我的】绘图分页 */
export const getImagePageMy = async (params: PageParam) => {
  return await request.get<PageResult<AiImageRespVO[]>>({ url: `/ai1/image/my-page`, params })
}

/** 查询图片市场分页 */
export const getImageMarketPage = async (params: AiImagePublicPageReqVO) => {
  return await request.get<PageResult<AiImageRespVO[]>>({ url: `/ai1/image/market-page`, params })
}

/** 查询图片市场详情 */
export const getImageMarketDetail = async (id: number) => {
  return await request.get<AiImageRespVO>({ url: `/ai1/image/market-detail?id=${id}` })
}

/** 查询【我的】绘图记录：包含按钮动作、局部重绘产生的子任务；不存在时返回空 */
export const getImageMy = async (id: number) => {
  return await request.get<AiImageRespVO | null>({ url: `/ai1/image/get-my?id=${id}` })
}

/** 按编号查询【我的】绘图记录列表 */
export const getImageListMyByIds = async (ids: number[]) => {
  return await request.get<AiImageRespVO[]>({
    url: `/ai1/image/my-list-by-ids`,
    params: { ids: ids.join(',') }
  })
}

/** 生成图片：返回绘画编号 */
export const drawImage = async (data: AiImageDrawReqVO) => {
  return await request.post<number>({ url: `/ai1/image/draw`, data })
}

/** 生成专业绘画指令：使用默认的对话模型，把描述改写为专业的绘画提示词 */
export const optimizePrompt = async (prompt: string) => {
  return await request.post<string>({ url: `/ai1/image/optimize-prompt`, data: { prompt } })
}

/** 删除【我的】绘画记录 */
export const deleteImageMy = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/image/delete-my?id=${id}` })
}

/** 【Midjourney】生成图片：文生图、图生图、一致性 */
export const midjourneyImagine = async (data: AiMidjourneyImagineReqVO) => {
  return await request.post<number>({ url: `/ai1/image/midjourney/imagine`, data })
}

/** 【Midjourney】融图 */
export const midjourneyBlend = async (data: AiMidjourneyBlendReqVO) => {
  return await request.post<number>({ url: `/ai1/image/midjourney/blend`, data })
}

/** 【Midjourney】换脸 */
export const midjourneySwapFace = async (data: AiMidjourneySwapFaceReqVO) => {
  return await request.post<number>({ url: `/ai1/image/midjourney/swap-face`, data })
}

/** 【Midjourney】Action 操作（二次生成图片）：例如说放大、缩小、U1、U2 等 */
export const midjourneyAction = async (data: AiMidjourneyActionReqVO) => {
  return await request.post<number>({ url: `/ai1/image/midjourney/action`, data })
}

/** 【Midjourney】局部重绘：提交蒙版，黑色背景，白色为重绘区域 */
export const midjourneyModal = async (data: AiMidjourneyModalReqVO) => {
  return await request.post<number>({ url: `/ai1/image/midjourney/modal`, data })
}

/** 查询绘画分页 */
export const getImagePage = async (params: AiImagePageReqVO) => {
  return await request.get<PageResult<AiImageRespVO[]>>({ url: `/ai1/image/page`, params })
}

/** 查询绘画：包含按钮动作、局部重绘产生的子任务；不存在时返回空 */
export const getImage = async (id: number) => {
  return await request.get<AiImageRespVO | null>({ url: `/ai1/image/get?id=${id}` })
}

/** 更新绘画：目前只支持修改是否发布 */
export const updateImage = async (data: AiImageUpdateReqVO) => {
  return await request.put<boolean>({ url: '/ai1/image/update', data })
}

/** 删除绘画 */
export const deleteImage = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/image/delete?id=` + id })
}
