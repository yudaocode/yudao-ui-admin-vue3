import type {
  AiDramaAudioRespVO,
  AiDramaCharacterRespVO,
  AiDramaLocationRespVO,
  AiDramaMotionReferenceRespVO,
  AiDramaVisualAssetRespVO
} from '@/api/ai1/creation/drama/asset'
import type { AiDramaScriptRespVO } from '@/api/ai1/creation/drama/script'
import type { AiDramaStoryboardRespVO } from '@/api/ai1/creation/drama/storyboard'

import request from '@/config/axios'

/** AI 短剧项目分页 Request VO */
export interface AiDramaProjectPageReqVO extends PageParam {
  userId?: number // 用户编号
  name?: string // 项目名称，模糊匹配
  status?: number // 状态，参见 AiDramaProjectStatusEnum 枚举
  composeStatus?: number // 成片状态，参见 AiDramaStatusEnum 枚举
  publicStatus?: boolean // 是否公开
  aspectRatio?: string // 画幅，参见 AiDramaAspectRatioEnum 枚举
  createTime?: string[] // 创建时间
}

/** AI 短剧【我的】项目分页 Request VO */
export interface AiDramaProjectMyPageReqVO extends PageParam {
  name?: string // 项目名称，模糊匹配
  status?: number // 状态，参见 AiDramaProjectStatusEnum 枚举
  composeStatus?: number // 成片状态，参见 AiDramaStatusEnum 枚举
  publicStatus?: boolean // 是否公开
}

/** AI 短剧公开作品分页 Request VO */
export interface AiDramaProjectPublicPageReqVO extends PageParam {
  keyword?: string // 关键字：作品名称或画风
  aspectRatio?: string // 画幅，参见 AiDramaAspectRatioEnum 枚举；按成片实际使用的画幅筛选
  durationType?: number // 时长，参见 AiDramaDurationTypeEnum 枚举
}

/** AI 短剧项目创建 / 修改 Request VO */
export interface AiDramaProjectSaveReqVO {
  id?: number // 编号（修改时必填）
  name: string // 项目名称
  description?: string // 项目简介
  idea?: string // 故事想法
  style?: number // 画风，参见 AiDramaStyleEnum 枚举
  aestheticSkillId?: number // 美学技能编号：资产出图使用
  directorSkillId?: number // 导演技能编号：拆分分镜使用
  storyboardSkillIds?: number[] // 分镜技能编号：拆分分镜时按顺序追加
  composeAspectRatio?: string // 画幅，参见 AiDramaAspectRatioEnum 枚举
}

/** AI 短剧项目公开状态修改 Request VO */
export interface AiDramaProjectUpdatePublicReqVO {
  id: number // 编号
  publicStatus: boolean // 是否公开
}

/** AI 短剧成片合成 Request VO */
export interface AiDramaComposeReqVO {
  projectId: number // 项目编号
  storyboardIds: number[] // 镜头编号：按顺序拼接，至少 2 个已完成的镜头
  aspectRatio: string // 画幅，参见 AiDramaAspectRatioEnum 枚举
  transitionType: number // 转场类型，参见 AiDramaTransitionTypeEnum 枚举
  transitionDuration?: number // 转场时长（秒）
  narrationAudioId?: number // 旁白音频编号（可选）
  watermarkText?: string // 水印文字（可选）
}

/** AI 短剧项目 Response VO */
export interface AiDramaProjectRespVO {
  id: number // 编号
  userId: number // 用户编号
  userNickname?: string // 用户昵称
  name: string // 项目名称
  description?: string // 项目简介
  idea?: string // 故事想法
  style?: number // 画风，参见 AiDramaStyleEnum 枚举
  aestheticSkillId?: number // 美学技能编号
  directorSkillId?: number // 导演技能编号
  storyboardSkillIds?: number[] // 分镜技能编号：有序
  status: number // 状态，参见 AiDramaProjectStatusEnum 枚举
  publicStatus: boolean // 是否公开
  composeAspectRatio?: string // 画幅，参见 AiDramaAspectRatioEnum 枚举；项目的设置，成片使用
  composeTransitionType?: number // 转场类型，参见 AiDramaTransitionTypeEnum 枚举
  composeTransitionDurationSeconds?: number // 转场时长（秒）
  composeStatus?: number // 成片状态，参见 AiDramaStatusEnum 枚举；为空表示未合成
  composeProgress?: number // 合成进度（百分比）
  composeFileUrl?: string // 成片地址
  composeDuration?: number // 成片时长（秒）
  composeStoryboardCount?: number // 成片镜头数：成片实际拼接的
  composeErrorMessage?: string // 合成失败原因
  composeFinishTime?: Date // 合成完成时间
  composeStale?: boolean // 成片是否需要重新合成，只在项目详情返回
  composeStaleReason?: string // 需要重新合成的原因：只在项目详情返回
  storyboardCount?: number // 镜头数
  storyboardSuccessCount?: number // 已完成视频的镜头数
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** AI 短剧项目详情 Response VO：工作台、管理端只读详情共用 */
export interface AiDramaProjectDetailRespVO {
  project: AiDramaProjectRespVO // 项目
  script?: AiDramaScriptRespVO // 当前剧本（最新一条）
  characters: AiDramaCharacterRespVO[] // 角色：含形象版本与样音
  locations: AiDramaLocationRespVO[] // 场景
  visualAssets: AiDramaVisualAssetRespVO[] // 视觉资产：道具、关键帧，以及它们的历史版本
  audios: AiDramaAudioRespVO[] // 项目音频：旁白、配乐、参考音频等不属于角色的音频
  motionReferences: AiDramaMotionReferenceRespVO[] // 动作参考视频
  storyboards: AiDramaStoryboardRespVO[] // 分镜
}

/** AI 短剧公开作品 Response VO：只包含白名单字段，不返回剧本正文、提示词与资产配置 */
export interface AiDramaPublicRespVO {
  id: number // 编号
  name: string // 作品名称
  style?: number // 画风，参见 AiDramaStyleEnum 枚举
  aspectRatio?: string // 画幅，参见 AiDramaAspectRatioEnum 枚举；成片实际使用的画幅
  composeFileUrl?: string // 成片地址：用于播放
  composeDuration?: number // 成片时长（秒）
  storyboardCount?: number // 镜头数：成片实际拼接的镜头数
  userId?: number // 作者编号
  userNickname?: string // 作者昵称
  owner?: boolean // 是否本人的作品
  updateTime?: Date // 更新时间
  outline?: string // 剧情简介：取剧本大纲；只在详情返回
  characters?: {
    name: string // 角色名称
    imageUrl?: string // 选用的形象图
  }[] // 出场角色；只在详情返回
}

/** 新增项目 */
export const createDramaProject = async (data: AiDramaProjectSaveReqVO) => {
  return await request.post<number>({ url: `/ai1/drama/project/create`, data })
}

/** 更新【我的】项目 */
export const updateDramaProjectMy = async (data: AiDramaProjectSaveReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/project/update-my`, data })
}

/** 删除【我的】项目 */
export const deleteDramaProjectMy = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/drama/project/delete-my?id=${id}` })
}

/** 查询【我的】项目分页 */
export const getDramaProjectMyPage = async (params: AiDramaProjectMyPageReqVO) => {
  return await request.get<PageResult<AiDramaProjectRespVO[]>>({
    url: `/ai1/drama/project/my-page`,
    params
  })
}

/** 查询【我的】项目详情：包含剧本、资产、分镜，用于工作台 */
export const getDramaProjectDetailMy = async (id: number) => {
  return await request.get<AiDramaProjectDetailRespVO>({
    url: `/ai1/drama/project/get-detail-my?id=${id}`
  })
}

/** 合成成片：异步合成，前端轮询项目详情的成片状态 */
export const composeDramaProject = async (data: AiDramaComposeReqVO) => {
  return await request.post<boolean>({ url: `/ai1/drama/project/compose`, data })
}

/** 查询短剧市场分页：同租户已公开、成片已完成的项目 */
export const getDramaProjectMarketPage = async (params: AiDramaProjectPublicPageReqVO) => {
  return await request.get<PageResult<AiDramaPublicRespVO[]>>({
    url: `/ai1/drama/project/market-page`,
    params
  })
}

/** 查询短剧市场详情：只返回成片、梗概、角色等展示信息 */
export const getDramaProjectMarketDetail = async (id: number) => {
  return await request.get<AiDramaPublicRespVO>({
    url: `/ai1/drama/project/market-detail?id=${id}`
  })
}

/** 查询项目分页：用于【短剧制作管理】 */
export const getDramaProjectPage = async (params: AiDramaProjectPageReqVO) => {
  return await request.get<PageResult<AiDramaProjectRespVO[]>>({
    url: `/ai1/drama/project/page`,
    params
  })
}

/** 查询项目详情：用于【短剧制作管理】只读查看 */
export const getDramaProjectDetail = async (id: number) => {
  return await request.get<AiDramaProjectDetailRespVO>({
    url: `/ai1/drama/project/get-detail?id=${id}`
  })
}

/** 更新项目的公开状态：用于【短剧制作管理】 */
export const updateDramaProjectPublicStatus = async (data: AiDramaProjectUpdatePublicReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/project/update-public`, data })
}

/** 删除项目：用于【短剧制作管理】 */
export const deleteDramaProject = async (id: number) => {
  return await request.delete<boolean>({ url: `/ai1/drama/project/delete?id=${id}` })
}
