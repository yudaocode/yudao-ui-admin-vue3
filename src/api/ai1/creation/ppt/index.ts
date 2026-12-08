import request from '@/config/axios'

/** AI PPT 分页 Request VO */
export interface AiPptPageReqVO extends PageParam {
  userId?: number // 用户编号
  title?: string // 标题，模糊匹配
  status?: number // 状态，参见 AiPptStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** AI PPT 生成 Request VO */
export interface AiPptGenerateReqVO {
  source: number // 素材来源，参见 AiPptSourceEnum 枚举
  content?: string // 大纲内容（粘贴大纲）
  fileUrl?: string // 材料文件地址（上传材料），先上传到文件服务
  prompt?: string // 风格与设计要求
  mode: number // 格式，参见 AiPptModeEnum 枚举
  language: string // 语言：zh-CN、en
  pageCount: number // 页数
  imageModelId: number // 绘图模型编号
}

/** AI PPT 单页重绘 Request VO：用修改后的完整提示词重新出图 */
export interface AiPptRedrawReqVO {
  id: number // PPT 编号
  slideIndex: number // 页码，从 1 开始
  prompt: string // 完整的生图提示词
}

/** AI PPT 切换单页图片版本 Request VO */
export interface AiPptSlideImageReqVO {
  id: number // PPT 编号
  slideIndex: number // 页码，从 1 开始
  imageUrl: string // 图片地址，必须是该页的历史版本之一
}

/** AI PPT 幻灯片的一个图片版本 */
export interface AiPptSlideImage {
  url: string // 图片地址：库里保存的地址，切换版本时提交它
  prompt: string // 实际发给绘图模型的完整提示词
  createTime: Date // 生成时间
}

/** AI PPT 幻灯片（一页） */
export interface AiPptSlide {
  index: number // 页码，从 1 开始
  theme?: string // 本页主题
  title?: string // 本页标题
  points?: string[] // 本页要点
  imagePrompt?: string // 首次生图的提示词
  imageUrl?: string // 当前图地址，与历史版本的 url 对应；为空表示本页还没有图
  status?: number // 本页最近一次生成的状态，为空表示待生成，参见 AiPptStatusEnum 枚举
  errorMessage?: string // 本页最近一次失败的原因
  images?: AiPptSlideImage[] // 历史版本
}

/** AI PPT Response VO */
export interface AiPptRespVO {
  id: number // 编号
  userId: number // 用户编号
  userNickname?: string // 用户昵称，仅管理端返回
  title: string // 标题
  source: number // 素材来源，参见 AiPptSourceEnum 枚举
  content?: string // 大纲或材料文本
  fileUrl?: string // 上传材料文件地址
  prompt?: string // 风格与设计要求
  mode: number // 格式，参见 AiPptModeEnum 枚举
  language: string // 语言：zh-CN、en
  pageCount: number // 请求页数
  chatModelId: number // 对话模型编号
  imageModelId: number // 绘图模型编号
  slides?: AiPptSlide[] // 分镜与配图
  coverUrl?: string // 封面图地址
  slideCount: number // 分镜页数
  finishCount: number // 已有配图页数
  status: number // 状态，参见 AiPptStatusEnum 枚举
  errorMessage?: string // 失败原因
  finishTime?: Date // 完成时间
  createTime: Date // 创建时间
}

const EXPORT_TIMEOUT = 5 * 60 * 1000 // 导出需要逐页下载图片，超时时间放宽到 5 分钟

/** 生成 PPT：上传材料时只提交文件地址，由后端按地址读取 */
export const generatePpt = async (data: AiPptGenerateReqVO) => {
  return await request.post<number>({ url: '/ai1/ppt/generate', data })
}

/** 继续生成【我的】PPT */
export const resumePptMy = async (id: number) => {
  return await request.post<boolean>({ url: '/ai1/ppt/resume-my?id=' + id })
}

/** 重绘【我的】PPT 的一页 */
export const redrawSlideMy = async (data: AiPptRedrawReqVO) => {
  return await request.post<boolean>({ url: '/ai1/ppt/redraw-slide-my', data })
}

/** 切换【我的】PPT 一页的图片版本 */
export const updateSlideImageMy = async (data: AiPptSlideImageReqVO) => {
  return await request.put<boolean>({ url: '/ai1/ppt/update-slide-image-my', data })
}

/** 获得【我的】PPT 分页 */
export const getPptMyPage = async (params: PageParam) => {
  return await request.get<PageResult<AiPptRespVO[]>>({ url: '/ai1/ppt/my-page', params })
}

/** 获得【我的】PPT */
export const getPptMy = async (id: number) => {
  return await request.get<AiPptRespVO>({ url: '/ai1/ppt/get-my?id=' + id })
}

/** 导出【我的】PPT：仅已完成，format 参见 AiPptExportFormatEnum */
export const exportPptMy = async (id: number, format: string) => {
  return await request.download<Blob>({
    url: '/ai1/ppt/export-my',
    params: { id, format },
    timeout: EXPORT_TIMEOUT
  })
}

/** 删除【我的】PPT */
export const deletePptMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/ppt/delete-my?id=' + id })
}

/** 获得 PPT 分页 */
export const getPptPage = async (params: AiPptPageReqVO) => {
  return await request.get<PageResult<AiPptRespVO[]>>({ url: '/ai1/ppt/page', params })
}

/** 获得 PPT */
export const getPpt = async (id: number) => {
  return await request.get<AiPptRespVO>({ url: '/ai1/ppt/get?id=' + id })
}

/** 导出 PPT：仅已完成，format 参见 AiPptExportFormatEnum */
export const exportPpt = async (id: number, format: string) => {
  return await request.download<Blob>({
    url: '/ai1/ppt/export',
    params: { id, format },
    timeout: EXPORT_TIMEOUT
  })
}

/** 删除 PPT */
export const deletePpt = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/ppt/delete?id=' + id })
}
