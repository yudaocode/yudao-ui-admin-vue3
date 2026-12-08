import request from '@/config/axios'

/** AI 短剧分镜台词 */
export interface AiDramaStoryboardDialogue {
  characterId?: number // 发言人角色编号；旁白为空
  line: string // 台词
}

/** AI 短剧分镜出场角色引用：引用一个形象，并指定站位 */
export interface AiDramaStoryboardCharacterRef {
  appearanceId?: number // 角色形象编号
  slot?: string // 站位：取自场景的可站位置
}

/** AI 短剧分镜表演指导 */
export interface AiDramaStoryboardActingNote {
  name: string // 角色名
  acting: string // 表演指令：本镜该角色的神态、动作与情绪
}

/** AI 短剧分镜连续性设置：只列出工作台编辑的字段，其它规划字段原样保留 */
export interface AiDramaStoryboardContinuity {
  voiceSpeakerIds?: number[] // 参考音频的发言角色编号；为空时按台词的发言角色
  manualStartFrame?: { url?: string } // 手动起始帧：优先于关键帧
  useFirstFrame?: boolean // 是否使用起始帧生成视频：缺省是
  includeLocation?: boolean // 视频参考图是否包含场景图：缺省是
  videoReferenceMode?: string // 视频参考模式，例如 multi_shot；为空按单镜
  referenceVideoUrls?: string[] // 动作参考视频地址
  materialUrls?: string[] // 素材图片地址：有素材时直接渲染为镜头视频
  frameFocus?: string // 关键帧画面焦点
  keyframeDirective?: string // 关键帧导演指令
  [key: string]: any
}

/** AI 短剧分镜创建 / 修改 Request VO */
export interface AiDramaStoryboardSaveReqVO {
  id?: number // 编号（修改时必填）
  projectId?: number // 项目编号（创建时必填）
  scriptId?: number // 剧本编号：创建时有效，为空时为当前剧本
  sceneNo?: number // 镜头序号
  title?: string // 镜头标题
  sourceText?: string // 剧本原文
  sceneText?: string // 画面描述
  sceneType?: number // 场景类型，参见 ai1_drama_scene_type 字典
  shotType?: string // 景别
  cameraMove?: string // 运镜
  duration?: number // 预计时长（秒）
  photographyRules?: Record<string, any> // 摄影规则
  actingNotes?: AiDramaStoryboardActingNote[] // 表演指导
  imagePrompt?: string // 图片提示词
  videoPrompt?: string // 视频提示词
  dialogues?: AiDramaStoryboardDialogue[] // 台词
  characters?: AiDramaStoryboardCharacterRef[] // 出场角色：形象与站位
  locationId?: number // 引用的场景编号
  visualAssetIds?: number[] // 道具编号：为空时按道具关联的镜头序号，空数组表示本镜没有道具
  continuity?: AiDramaStoryboardContinuity // 连续性设置
  videoModelId?: number // 镜头的视频模型编号：为空时使用生成时所选的
  videoResolution?: string // 镜头的分辨率：与视频模型一起生效，空串表示不传
}

/** AI 短剧镜头视频生成 Request VO：单个镜头或项目批量共用 */
export interface AiDramaStoryboardVideoReqVO {
  id: number // 编号：单个生成时为分镜编号，批量生成时为项目编号
  modelId: number // 视频模型编号
  scriptId?: number // 剧本编号：批量生成时有效
  resolution?: string // 分辨率：为空时不传
  requestId?: string // 请求编号：单个生成时有效，前端每次点击生成一个，网络重试时沿用
}

/** AI 短剧镜头关键帧生成 Request VO */
export interface AiDramaStoryboardFrameReqVO {
  id: number // 分镜编号
  modelId: number // 绘画模型编号
  revisePrompt?: string // 构图修正说明：不为空时，以当前关键帧为参考修正构图
}

/** AI 短剧批量生成关键帧 Request VO：当前剧本中镜头序号在范围内、还没有关键帧的镜头 */
export interface AiDramaStoryboardFrameBatchReqVO {
  projectId: number // 项目编号
  modelId: number // 绘画模型编号
  startSceneNo: number // 开始的镜头序号
  endSceneNo: number // 结束的镜头序号（包含）
}

/** AI 短剧导入外部视频为镜头视频 Request VO */
export interface AiDramaStoryboardImportVideoReqVO {
  id: number // 分镜编号
  fileUrl: string // 视频地址：先通过文件上传接口上传
}

/** AI 短剧镜头发言角色设置 Request VO */
export interface AiDramaStoryboardSpeakerReqVO {
  id: number // 分镜编号
  characterIds?: number[] // 发言角色编号：按顺序；为空表示按台词自动识别
}

/** AI 短剧镜头视频提交结果确认 Request VO：提交结果未知时，填写在服务商控制台核对到的任务编号 */
export interface AiDramaVideoSubmissionResolveReqVO {
  id: number // 提交记录编号
  taskId: string // 上游视频任务编号
}

/** AI 短剧分镜 Response VO */
export interface AiDramaStoryboardRespVO {
  id: number // 编号
  projectId: number // 项目编号
  scriptId?: number // 剧本编号
  sceneNo?: number // 镜头序号
  title?: string // 镜头标题
  sourceText?: string // 剧本原文
  sceneText?: string // 画面描述
  sceneType?: number // 场景类型，参见 ai1_drama_scene_type 字典
  shotType?: string // 景别
  cameraMove?: string // 运镜
  duration?: number // 预计时长（秒）
  photographyRules?: Record<string, any> // 摄影规则
  actingNotes?: AiDramaStoryboardActingNote[] // 表演指导
  imagePrompt?: string // 图片提示词：生成关键帧使用
  videoPrompt?: string // 视频提示词
  dialogues?: AiDramaStoryboardDialogue[] // 台词
  characters?: AiDramaStoryboardCharacterRef[] // 出场角色：形象与站位
  locationId?: number // 引用的场景编号
  visualAssetIds?: number[] // 道具编号：为空时按道具关联的镜头序号
  continuity?: AiDramaStoryboardContinuity // 连续性设置
  taskId?: string // 上游视频任务编号
  videoStatus?: number // 镜头视频状态，参见 AiDramaStatusEnum 枚举
  videoUrl?: string // 镜头视频地址
  lastFrameUrl?: string // 镜头视频尾帧地址
  videoModelId?: number // 视频模型编号：镜头的设置，或上次生成使用的
  videoModel?: string // 视频模型标识
  videoResolution?: string // 分辨率：空串表示不传
  errorMessage?: string // 失败原因
  planWarnings?: string[] // 规划提示：只在规划分镜时返回，例如角色指定的形象无法唯一匹配
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** AI 短剧镜头声音预览的发言角色 */
export interface AiDramaStoryboardVoiceSpeaker {
  characterId: number // 角色编号
  name: string // 角色名
  voiceDescription?: string // 声音描述：作为文字说明写入视频提示词
  sampleAudioUrl?: string // 选用样音的地址：为空表示没有选用样音
}

/** AI 短剧镜头声音预览的参考音频 */
export interface AiDramaStoryboardVoiceReferenceAudio {
  url: string // 音频地址
  description: string // 说明
}

/** AI 短剧镜头声音预览 Response VO：生成镜头视频时使用的发言角色、参考音频 */
export interface AiDramaStoryboardVoiceRespVO {
  explicit: boolean // 是否手动指定了发言角色：否则按台词自动识别
  speakers: AiDramaStoryboardVoiceSpeaker[] // 发言角色：按顺序
  referenceAudios: AiDramaStoryboardVoiceReferenceAudio[] // 参考音频：按提交时的编号顺序；视频模型不支持参考音频时不带
}

/** AI 短剧镜头视频提交前的视频 */
export interface AiDramaVideoSubmissionVideoSnapshot {
  taskId?: string // 上游视频任务编号
  videoStatus?: number // 镜头视频状态，参见 AiDramaStatusEnum 枚举
  videoUrl?: string // 镜头视频地址
  lastFrameUrl?: string // 镜头视频尾帧地址
}

/** AI 短剧镜头视频提交记录 Response VO */
export interface AiDramaVideoSubmissionRespVO {
  id: number // 编号
  requestId: string // 请求编号
  storyboardId: number // 分镜编号
  parametersHash: string // 参数哈希
  modelId?: number // 视频模型编号
  model?: string // 视频模型标识
  taskId?: string // 上游视频任务编号：为空且待处理时，提交结果未知
  status: number // 状态，参见 AiDramaStatusEnum 枚举
  videoUrl?: string // 视频地址
  lastFrameUrl?: string // 视频尾帧地址
  errorMessage?: string // 失败原因
  previousVideo?: AiDramaVideoSubmissionVideoSnapshot // 提交前的视频
  createTime: Date // 提交时间
}

/** 创建分镜：返回分镜编号 */
export const createDramaStoryboard = async (data: AiDramaStoryboardSaveReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/storyboard/create`, data })
}

/** 修改分镜：镜头视频生成中时不允许 */
export const updateDramaStoryboard = async (data: AiDramaStoryboardSaveReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/storyboard/update`, data })
}

/** 删除分镜 */
export const deleteDramaStoryboard = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/drama/storyboard/delete?id=${id}` })
}

/** 获得分镜：包括历史剧本版本的分镜；不存在时为空 */
export const getDramaStoryboard = async (id: number) => {
  return await request.get<AiDramaStoryboardRespVO | undefined>({
    url: `/ai1/drama/storyboard/get?id=${id}`
  })
}

/** 获得剧本版本的分镜列表：用于只读查看历史剧本版本的镜头 */
export const getDramaStoryboardList = async (scriptId: number) => {
  return await request.get<AiDramaStoryboardRespVO[]>({
    url: `/ai1/drama/storyboard/list?scriptId=${scriptId}`
  })
}

/** 生成镜头视频：id 为分镜编号；requestId 每次点击生成一个，网络重试时沿用 */
export const generateDramaStoryboardVideo = async (data: AiDramaStoryboardVideoReqVO) => {
  return await request.post<boolean>({ url: `/ai1/drama/storyboard/generate-video`, data })
}

/** 批量生成镜头视频：id 为项目编号；未生成、已失败的镜头逐个提交，返回提交的数量 */
export const generateDramaStoryboardVideoBatch = async (data: AiDramaStoryboardVideoReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/storyboard/generate-video-batch`, data })
}

/** 生成镜头关键帧：异步出图；有修正说明时以当前关键帧为参考 */
export const generateDramaStoryboardFrame = async (data: AiDramaStoryboardFrameReqVO) => {
  return await request.post<boolean>({ url: `/ai1/drama/storyboard/generate-frame`, data })
}

/** 批量生成镜头关键帧：当前剧本中镜头序号在范围内、还没有关键帧的镜头，返回提交的数量 */
export const generateDramaStoryboardFrameBatch = async (data: AiDramaStoryboardFrameBatchReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/storyboard/generate-frame-batch`, data })
}

/** 承接上一镜头：上一镜头视频的尾帧，作为本镜头的起始帧 */
export const useDramaPreviousLastFrame = async (id: number) => {
  return await request.put<boolean>({
    url: `/ai1/drama/storyboard/use-previous-last-frame?id=${id}`
  })
}

/** 素材图片渲染为镜头视频 */
export const renderDramaStoryboardMaterial = async (id: number) => {
  return await request.post<boolean>({ url: `/ai1/drama/storyboard/render-material?id=${id}` })
}

/** 导入外部视频为镜头视频：直接作为已完成的镜头视频 */
export const importDramaStoryboardVideo = async (data: AiDramaStoryboardImportVideoReqVO) => {
  return await request.post<boolean>({ url: `/ai1/drama/storyboard/import-video`, data })
}

/** 获得镜头的声音预览：生成镜头视频时使用的发言角色、参考音频 */
export const getDramaStoryboardVoice = async (id: number) => {
  return await request.get<AiDramaStoryboardVoiceRespVO>({
    url: `/ai1/drama/storyboard/get-voice?id=${id}`
  })
}

/** 设置镜头的发言角色：为空时按台词自动识别 */
export const updateDramaStoryboardSpeakers = async (data: AiDramaStoryboardSpeakerReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/storyboard/update-speakers`, data })
}

/** 获得镜头视频的提交记录：新的在前 */
export const getDramaVideoSubmissionList = async (storyboardId: number) => {
  return await request.get<AiDramaVideoSubmissionRespVO[]>({
    url: `/ai1/drama/storyboard/video-submission/list?storyboardId=${storyboardId}`
  })
}

/** 确认提交结果未知的任务编号：填写在服务商控制台核对到的任务编号，镜头改为生成中 */
export const resolveDramaVideoSubmission = async (data: AiDramaVideoSubmissionResolveReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/storyboard/video-submission/resolve`, data })
}

/** 确认提交结果未知的提交为已失败：已核对服务商未创建任务 */
export const confirmDramaVideoSubmissionFail = async (id: number) => {
  return await request.put<boolean>({
    url: `/ai1/drama/storyboard/video-submission/confirm-fail?id=${id}`
  })
}

/** 使用提交记录的视频：previous 为 true 时恢复提交前的视频，否则使用本次提交成功的视频 */
export const useDramaVideoSubmission = async (id: number, previous: boolean) => {
  return await request.put<boolean>({
    url: `/ai1/drama/storyboard/video-submission/use-video?id=${id}&previous=${previous}`
  })
}
