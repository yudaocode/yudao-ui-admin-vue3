import request from '@/config/axios'

/** AI 音乐分页 Request VO */
export interface AiMusicPageReqVO extends PageParam {
  userId?: number // 用户编号
  title?: string // 音乐名称，模糊匹配
  status?: number // 音乐状态，参见 AiMusicStatusEnum 枚举
  generateMode?: number // 生成模式，参见 AiMusicGenerateModeEnum 枚举
  publicStatus?: boolean // 是否公开
  keyword?: string // 关键词，模糊匹配歌曲描述或歌词
  createTime?: string[] // 创建时间
}

/** AI 音乐市场分页 Request VO */
export interface AiMusicPublicPageReqVO extends PageParam {
  title?: string // 音乐名称，模糊匹配
}

/** AI 音乐创作（灵感 / 自定义） Request VO */
export interface AiMusicGenerateReqVO {
  generateMode: number // 生成模式，参见 AiMusicGenerateModeEnum 枚举，只支持灵感模式、自定义模式
  modelId: number // 模型编号
  prompt?: string // 歌曲描述（灵感模式）
  lyric?: string // 歌词（自定义模式）
  tags?: string // 音乐风格，多个用英文逗号分隔
  title?: string // 歌曲名称（自定义模式）
  makeInstrumental?: boolean // 是否纯音乐
}

/** AI 音乐续写 Request VO */
export interface AiMusicExtendReqVO {
  id: number // 来源音乐编号
  extendSeconds: number // 续写起点（秒），不能超过原曲时长
  lyric?: string // 续写的歌词
  tags?: string // 音乐风格
  title: string // 歌曲名称
}

/** AI 音乐上传 Request VO */
export interface AiMusicUploadReqVO {
  modelId: number // 模型编号
  fileUrl: string // 音频文件地址，只支持 mp3、wav
  title?: string // 歌曲名称，默认取文件名
}

/** AI 修改我的音乐 Request VO */
export interface AiMusicUpdateMyReqVO {
  id: number // 编号
  title?: string // 音乐名称
  coverUrl?: string // 封面地址，来自文件上传
}

/** AI 音乐修改 Request VO */
export interface AiMusicUpdateReqVO {
  id: number // 编号
  publicStatus: boolean // 是否公开
}

/** AI 音乐生成歌词 Response VO */
export interface AiMusicLyricRespVO {
  title?: string // 歌曲名称，取生成内容的第一行
  lyric: string // 歌词
}

/** AI 音乐 Response VO */
export interface AiMusicRespVO {
  id: number // 编号
  userId: number // 用户编号
  userNickname?: string // 用户昵称
  generateMode: number // 生成模式，参见 AiMusicGenerateModeEnum 枚举
  platform: string // 平台，参见 AiPlatformEnum 枚举
  modelId: number // 模型编号
  model: string // 模型标识
  providerId?: number // 模型供应商编号（仅管理端）
  providerName?: string // 模型供应商名称（仅管理端）
  title?: string // 音乐名称
  prompt?: string // 歌曲描述（灵感模式）
  lyric?: string // 歌词
  tags?: string // 音乐风格
  makeInstrumental?: boolean // 是否纯音乐
  refMusicId?: number // 来源音乐编号（续写、拼接）
  extendSeconds?: number // 续写起点（秒）
  coverUrl?: string // 封面地址
  audioUrl?: string // 音频地址
  videoUrl?: string // 视频地址（中转返回，可能为空）
  duration?: number // 时长（秒）
  status: number // 状态，参见 AiMusicStatusEnum 枚举
  progress?: number // 进度（0-100）
  errorMessage?: string // 错误信息
  publicStatus: boolean // 是否公开
  playCount?: number // 播放次数
  taskId?: string // 供应商任务编号（仅管理端）
  clipId?: string // 供应商歌曲编号（仅管理端）
  finishTime?: Date // 完成时间
  createTime: Date // 创建时间
}

/** 生成音乐：灵感模式、自定义模式，返回音乐编号 */
export const generateMusic = async (data: AiMusicGenerateReqVO) => {
  return await request.post<number>({ url: '/ai1/music/generate', data })
}

/** 续写音乐 */
export const extendMusic = async (data: AiMusicExtendReqVO) => {
  return await request.post<number>({ url: '/ai1/music/extend', data })
}

/** 拼接音乐：把续写作品与原曲拼接为完整歌曲 */
export const concatMusic = async (id: number) => {
  return await request.post<number>({ url: '/ai1/music/concat', data: { id } })
}

/** 上传音乐：音频先上传到文件服务，再提交文件地址 */
export const uploadMusic = async (data: AiMusicUploadReqVO) => {
  return await request.post<number>({ url: '/ai1/music/upload', data })
}

/** 生成歌词 */
export const generateLyric = async (prompt: string) => {
  return await request.post<AiMusicLyricRespVO>({
    url: '/ai1/music/generate-lyric',
    data: { prompt }
  })
}

/** 查询【我的】音乐分页 */
export const getMusicMyPage = async (params: PageParam) => {
  return await request.get<PageResult<AiMusicRespVO[]>>({ url: '/ai1/music/my-page', params })
}

/** 查询音乐市场分页：同租户已公开、已完成的音乐 */
export const getMusicMarketPage = async (params: AiMusicPublicPageReqVO) => {
  return await request.get<PageResult<AiMusicRespVO[]>>({ url: '/ai1/music/market-page', params })
}

/** 查询音乐详情：本人的音乐，或已公开、已完成的音乐 */
export const getMusicDetail = async (id: number) => {
  return await request.get<AiMusicRespVO>({ url: '/ai1/music/get-detail?id=' + id })
}

/** 更新【我的】音乐：名称、封面 */
export const updateMyMusic = async (data: AiMusicUpdateMyReqVO) => {
  return await request.put<boolean>({ url: '/ai1/music/update-my', data })
}

/** 删除【我的】音乐 */
export const deleteMusicMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/music/delete-my?id=' + id })
}

/** 记录音乐播放：播放次数 +1 */
export const playMusic = async (id: number) => {
  return await request.post<boolean>({ url: '/ai1/music/play?id=' + id })
}

/** 查询音乐分页 */
export const getMusicPage = async (params: AiMusicPageReqVO) => {
  return await request.get<PageResult<AiMusicRespVO[]>>({ url: `/ai1/music/page`, params })
}

/** 查询音乐：不存在（例如已删除）时返回空 */
export const getMusic = async (id: number) => {
  return await request.get<AiMusicRespVO | null>({ url: `/ai1/music/get?id=` + id })
}

/** 更新音乐：目前只支持修改是否公开 */
export const updateMusic = async (data: AiMusicUpdateReqVO) => {
  return await request.put<boolean>({ url: '/ai1/music/update', data })
}

/** 删除音乐 */
export const deleteMusic = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/music/delete?id=` + id })
}
