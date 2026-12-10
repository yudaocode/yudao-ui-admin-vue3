import request from '@/config/axios'

/** AI 短剧资产出图 Request VO：角色形象、场景、视觉资产共用 */
export interface AiDramaImageGenerateReqVO {
  id: number // 编号：角色形象、场景或视觉资产的编号；一键补齐时为项目编号
  modelId: number // 绘画模型编号
}

/** AI 短剧音频 Response VO */
export interface AiDramaAudioRespVO {
  id: number // 编号
  projectId: number // 项目编号
  characterId?: number // 角色编号
  type: number // 类型，参见 AiDramaAudioTypeEnum 枚举
  name?: string // 名称
  text?: string // 文本
  voice?: string // 音色
  storyboardId?: number // 分镜编号：对白所属的镜头
  duration?: number // 时长（秒）
  fileUrl: string // 文件地址
  storyboardIds?: number[] // 使用的分镜编号：配乐、参考音频使用；为空表示候选
  volume?: number // 音量
  startOffset?: number // 起始偏移（秒）
  musicId?: number // AI 音乐编号：由 AI 音乐选用的配乐
  createTime?: Date // 创建时间
}

/** AI 短剧音频上传 Request VO：角色样音、旁白、配乐、参考音频 */
export interface AiDramaAudioCreateReqVO {
  projectId: number // 项目编号
  characterId?: number // 角色编号：角色样音必填，其它为空
  type: number // 类型，参见 AiDramaAudioTypeEnum 枚举
  name?: string // 名称
  fileUrl: string // 文件地址：先通过文件上传接口上传
  duration?: number // 时长（秒）
  storyboardIds?: number[] // 使用的分镜编号：配乐、参考音频使用；为空表示候选
}

/** AI 短剧配乐、参考音频修改 Request VO：名称、使用的分镜、音量、起始偏移 */
export interface AiDramaAudioUpdateReqVO {
  id: number // 编号
  name?: string // 名称
  storyboardIds?: number[] // 使用的分镜编号：为空表示候选
  volume?: number // 音量
  startOffset?: number // 起始偏移（秒）
}

/** AI 短剧音频生成 Request VO：使用语音模型合成角色样音或旁白 */
export interface AiDramaAudioGenerateReqVO {
  projectId: number // 项目编号
  characterId?: number // 角色编号：为空时生成旁白
  modelId: number // 语音模型编号
  voice: string // 音色
  text: string // 文本
  speed?: number // 语速倍数
}

/** AI 短剧选用 AI 音乐为配乐 Request VO */
export interface AiDramaAudioMusicReqVO {
  projectId: number // 项目编号
  musicId: number // AI 音乐编号：需为我的、已生成完成的音乐
  storyboardIds?: number[] // 使用的分镜编号：为空表示候选
}

/** AI 短剧动作参考 Response VO */
export interface AiDramaMotionReferenceRespVO {
  id: number // 编号
  projectId: number // 项目编号
  name: string // 名称
  fileUrl: string // 视频地址
  duration?: number // 时长（秒）
  createTime: Date // 创建时间
}

/** AI 短剧动作参考创建 Request VO */
export interface AiDramaMotionReferenceCreateReqVO {
  projectId: number // 项目编号
  name: string // 名称
  fileUrl: string // 视频地址：先通过文件上传接口上传
}

/** AI 短剧角色形象 Response VO */
export interface AiDramaAppearanceRespVO {
  id: number // 编号
  characterId: number // 角色编号
  appearanceIndex: number // 形象序号：0 为主形象
  changeReason?: string // 变化原因
  description?: string // 形象设定
  referenceImageUrl?: string // 形象参考图
  imageUrls?: string[] // 候选图地址
  imageDescriptions?: string[] // 候选图描述：与候选图一一对应
  selectedIndex?: number // 选用的候选下标
  previousImageUrls?: string[] // 上一版候选图地址：不为空时可撤销
  modelId?: number // 绘画模型编号
  status?: number // 最近一次生成的状态，参见 AiDramaStatusEnum 枚举
  errorMessage?: string // 生成失败原因
  updateTime?: Date // 更新时间
}

/** AI 短剧角色形象创建 / 修改 Request VO */
export interface AiDramaAppearanceSaveReqVO {
  id?: number // 编号（修改时必填）
  characterId?: number // 角色编号（创建时必填）
  changeReason?: string // 变化原因
  description?: string // 形象设定
  referenceImageUrl?: string // 形象参考图
  selectedIndex?: number // 选用的候选下标
}

/** AI 短剧角色 Response VO */
export interface AiDramaCharacterRespVO {
  id: number // 编号
  projectId: number // 项目编号
  name: string // 角色名称
  aliases?: string // 别名、称呼，多个以逗号分隔
  roleLevel?: string // 角色层级，参见 AiDramaCharacterRoleLevelEnum 枚举
  sex?: number // 性别，参见 SexEnum 枚举
  ageRange?: string // 年龄段
  personalityTags?: string[] // 性格标签
  costumeTier?: number // 服装华丽度，参见 AiDramaCharacterCostumeTierEnum 枚举
  description?: string // 角色设定
  prompt?: string // 角色出图提示词
  referenceImageUrl?: string // 角色参考图
  voiceDescription?: string // 声音描述
  sampleText?: string // 样音文本
  sampleAudioId?: number // 选用的样音编号
  appearances: AiDramaAppearanceRespVO[] // 形象版本
  audios: AiDramaAudioRespVO[] // 样音
}

/** AI 短剧角色创建 / 修改 Request VO */
export interface AiDramaCharacterSaveReqVO {
  id?: number // 编号（修改时必填）
  projectId?: number // 项目编号（创建时必填）
  name: string // 角色名称
  aliases?: string // 别名、称呼，多个以逗号分隔
  roleLevel?: string // 角色层级，参见 AiDramaCharacterRoleLevelEnum 枚举
  sex?: number // 性别，参见 SexEnum 枚举
  ageRange?: string // 年龄段
  personalityTags?: string[] // 性格标签
  costumeTier?: number // 服装华丽度，参见 AiDramaCharacterCostumeTierEnum 枚举
  description?: string // 角色设定
  prompt?: string // 角色出图提示词
  referenceImageUrl?: string // 角色参考图
  voiceDescription?: string // 声音描述
  sampleText?: string // 样音文本
}

/** AI 短剧场景 Response VO */
export interface AiDramaLocationRespVO {
  id: number // 编号
  projectId: number // 项目编号
  name: string // 场景名称
  description?: string // 场景设定
  crowd?: boolean // 是否有群众演员
  crowdDescription?: string // 群众演员描述
  availableSlots?: string[] // 可用站位
  descriptions?: string[] // 场景描述：一个场景可有多段描述
  referenceImageUrl?: string // 用户参考图
  imageUrls?: string[] // 候选图地址
  imageDescriptions?: string[] // 候选图描述：与候选图一一对应
  selectedIndex?: number // 选用的候选下标
  previousImageUrls?: string[] // 上一版候选图地址：不为空时可撤销
  modelId?: number // 绘画模型编号
  status?: number // 最近一次生成的状态，参见 AiDramaStatusEnum 枚举
  errorMessage?: string // 生成失败原因
  updateTime?: Date // 更新时间
}

/** AI 短剧场景创建 / 修改 Request VO */
export interface AiDramaLocationSaveReqVO {
  id?: number // 编号（修改时必填）
  projectId?: number // 项目编号（创建时必填）
  name: string // 场景名称
  description?: string // 场景设定
  crowd?: boolean // 是否有群众演员
  crowdDescription?: string // 群众演员描述
  availableSlots?: string[] // 可用站位
  descriptions?: string[] // 场景描述：一个场景可有多段描述
  referenceImageUrl?: string // 用户参考图
  selectedIndex?: number // 选用的候选下标
}

/** AI 短剧视觉资产的参考图与使用范围：道具使用 referenceImageUrl、shotNumbers；关键帧使用 urls、propsVersion、previousImageUrl */
export interface AiDramaVisualAssetReferenceImages {
  shotNumbers?: number[] // 道具出现的镜头序号
  referenceImageUrl?: string // 道具参考图
  urls?: string[] // 关键帧的参考图
  propsVersion?: string // 关键帧使用的道具版本
  previousImageUrl?: string // 上一版图片
}

/** AI 短剧视觉资产 Response VO */
export interface AiDramaVisualAssetRespVO {
  id: number // 编号
  projectId: number // 项目编号
  storyboardId?: number // 分镜编号：关键帧所属的镜头
  parentId?: number // 当前资产编号：不为空表示历史版本
  kind: number // 类型，参见 AiDramaVisualAssetKindEnum 枚举
  title?: string // 资产名称
  prompt?: string // 出图提示词
  referenceImages?: AiDramaVisualAssetReferenceImages // 参考图与使用范围
  imageUrl?: string // 结果图地址
  modelId?: number // 绘画模型编号
  model?: string // 绘画模型标识
  status?: number // 最近一次生成的状态，参见 AiDramaStatusEnum 枚举
  errorMessage?: string // 失败原因
  updateTime?: Date // 更新时间
}

/** AI 短剧道具创建 / 修改 Request VO：关键帧由分镜生成，不经过这里 */
export interface AiDramaVisualAssetSaveReqVO {
  id?: number // 编号（修改时必填）
  projectId?: number // 项目编号（创建时必填）
  title: string // 资产名称
  prompt?: string // 出图提示词
  referenceImageUrl?: string // 道具参考图
  shotNumbers?: number[] // 出现的镜头序号：分镜未单独指定道具时，按它匹配
}

const GENERATE_TIMEOUT = 5 * 60 * 1000 // 同步调用模型生成，超时时间放宽到 5 分钟

/** 新增角色：同时创建主形象（序号 0） */
export const createDramaCharacter = async (data: AiDramaCharacterSaveReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/asset/character/create`, data })
}

/** 更新角色 */
export const updateDramaCharacter = async (data: AiDramaCharacterSaveReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/asset/character/update`, data })
}

/** 删除角色：一并删除形象、样音 */
export const deleteDramaCharacter = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/drama/asset/character/delete?id=${id}` })
}

/** 新增角色形象 */
export const createDramaAppearance = async (data: AiDramaAppearanceSaveReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/asset/appearance/create`, data })
}

/** 更新角色形象：可修改选用的候选图 */
export const updateDramaAppearance = async (data: AiDramaAppearanceSaveReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/asset/appearance/update`, data })
}

/** 删除角色形象 */
export const deleteDramaAppearance = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/drama/asset/appearance/delete?id=${id}` })
}

/** 生成角色形象的候选图：异步出图，前端轮询项目详情 */
export const generateDramaAppearanceImage = async (data: AiDramaImageGenerateReqVO) => {
  return await request.post<boolean>({ url: `/ai1/drama/asset/appearance/generate-image`, data })
}

/** 删除角色形象的一张候选图：出图中不允许；删除前的候选图记为上一版，可撤销 */
export const deleteDramaAppearanceCandidate = async (id: number, index: number) => {
  return await request.delete<boolean>({
    url: `/ai1/drama/asset/appearance/delete-candidate?id=${id}&index=${index}`
  })
}

/** 撤销角色形象的上次候选图变更：恢复为上一版候选图，只能撤销一次 */
export const undoDramaAppearanceImage = async (id: number) => {
  return await request.put<boolean>({ url: `/ai1/drama/asset/appearance/undo-image?id=${id}` })
}

/** 新增场景 */
export const createDramaLocation = async (data: AiDramaLocationSaveReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/asset/location/create`, data })
}

/** 更新场景：可修改选用的候选图 */
export const updateDramaLocation = async (data: AiDramaLocationSaveReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/asset/location/update`, data })
}

/** 删除场景 */
export const deleteDramaLocation = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/drama/asset/location/delete?id=${id}` })
}

/** 生成场景的候选图：异步出图，前端轮询项目详情 */
export const generateDramaLocationImage = async (data: AiDramaImageGenerateReqVO) => {
  return await request.post<boolean>({ url: `/ai1/drama/asset/location/generate-image`, data })
}

/** 删除场景的一张候选图：出图中不允许；删除前的候选图记为上一版，可撤销 */
export const deleteDramaLocationCandidate = async (id: number, index: number) => {
  return await request.delete<boolean>({
    url: `/ai1/drama/asset/location/delete-candidate?id=${id}&index=${index}`
  })
}

/** 撤销场景的上次候选图变更：恢复为上一版候选图，只能撤销一次 */
export const undoDramaLocationImage = async (id: number) => {
  return await request.put<boolean>({ url: `/ai1/drama/asset/location/undo-image?id=${id}` })
}

/** 新增道具 */
export const createDramaVisualAsset = async (data: AiDramaVisualAssetSaveReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/asset/visual-asset/create`, data })
}

/** 更新道具 */
export const updateDramaVisualAsset = async (data: AiDramaVisualAssetSaveReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/asset/visual-asset/update`, data })
}

/** 删除道具：历史版本一并删除 */
export const deleteDramaVisualAsset = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/drama/asset/visual-asset/delete?id=${id}` })
}

/** 生成道具的图片：已有图片时先归档为历史版本；异步出图，前端轮询项目详情 */
export const generateDramaVisualAssetImage = async (data: AiDramaImageGenerateReqVO) => {
  return await request.post<boolean>({ url: `/ai1/drama/asset/visual-asset/generate-image`, data })
}

/** 撤销视觉资产的上次出图：道具、关键帧通用，与最近的历史版本互换 */
export const undoDramaVisualAssetImage = async (id: number) => {
  return await request.put<boolean>({ url: `/ai1/drama/asset/visual-asset/undo-image?id=${id}` })
}

/** 一键补齐图片：id 为项目编号；没有图片、且不在生成中的资产全部提交出图，返回提交的数量 */
export const generateDramaMissingImages = async (data: AiDramaImageGenerateReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/asset/generate-missing-images`, data })
}

/** 上传音频：角色样音、旁白、配乐、参考音频；文件先通过文件上传接口上传 */
export const createDramaAudio = async (data: AiDramaAudioCreateReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/asset/audio/create`, data })
}

/** 更新配乐、参考音频：名称、使用的分镜、音量、起始偏移；使用的分镜为空表示候选 */
export const updateDramaAudio = async (data: AiDramaAudioUpdateReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/asset/audio/update`, data })
}

/** 生成音频：使用语音模型同步合成；有角色时为样音，否则为旁白 */
export const generateDramaAudio = async (data: AiDramaAudioGenerateReqVO) => {
  return await request.post<number>({
    url: `/ai1/drama/asset/audio/generate`,
    data,
    timeout: GENERATE_TIMEOUT
  })
}

/** 选用样音：记录为角色选用的样音 */
export const selectDramaAudio = async (id: number) => {
  return await request.put<boolean>({ url: `/ai1/drama/asset/audio/select?id=${id}` })
}

/** 删除音频 */
export const deleteDramaAudio = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/drama/asset/audio/delete?id=${id}` })
}

/** 选用 AI 音乐为配乐：AI 音乐须已生成成功 */
export const createDramaMusicAudio = async (data: AiDramaAudioMusicReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/asset/audio/create-music`, data })
}

/** 新增动作参考视频：文件先通过文件上传接口上传 */
export const createDramaMotionReference = async (data: AiDramaMotionReferenceCreateReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/asset/motion-reference/create`, data })
}

/** 删除动作参考视频 */
export const deleteDramaMotionReference = async (id: number) => {
  return await request.delete<boolean>({
    url: `/ai1/drama/asset/motion-reference/delete?id=${id}`
  })
}
