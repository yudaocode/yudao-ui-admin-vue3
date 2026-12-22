import type { OaVoteOptionRespVO, OaVoteOptionSaveReqVO } from './vote'
import request from '@/config/axios'

/** OA 讨论 Response VO */
export interface OaDiscussionRespVO {
  id: number // 讨论编号
  userId?: number // 发布人用户编号
  userName?: string // 发布人用户昵称
  type: number // 讨论类型
  title: string // 标题
  content?: string // 内容
  fileUrls: string[] // 附件地址列表
  visitCount?: number // 访问次数
  replyCount?: number // 回复数
  likeCount?: number // 点赞数
  liked?: boolean // 当前用户是否已点赞
  likeUserNames?: string[] // 点赞人用户昵称列表
  voteMultiple?: boolean // 投票是否允许多选
  voteStartTime?: Date // 投票开始时间
  voteEndTime?: Date // 投票结束时间
  voteOptions?: OaVoteOptionRespVO[] // 投票选项列表
  createTime?: Date // 创建时间
}

/** OA 讨论新增/修改 Request VO */
export interface OaDiscussionSaveReqVO {
  id?: number // 讨论编号
  type: number // 讨论类型，参见 OaDiscussionTypeEnum 枚举
  title: string // 标题
  content?: string // 内容
  fileUrls: string[] // 附件地址列表
  voteMultiple?: boolean // 投票是否允许多选
  voteStartTime?: Date // 投票开始时间
  voteEndTime?: Date // 投票结束时间
  voteOptions?: OaVoteOptionSaveReqVO[] // 投票选项列表
}

/** OA 讨论分页 Request VO */
export interface OaDiscussionPageReqVO extends PageParam {
  sortingFields?: { field: string; order: string }[] // 排序字段
  title?: string // 标题
  type?: number // 讨论类型，参见 OaDiscussionTypeEnum 枚举
  userId?: number // 发布人用户编号
  createTime?: string[] // 创建时间范围
}

/** 查询讨论分页 */
export const getDiscussionPage = (params: OaDiscussionPageReqVO) => {
  return request.get<PageResult<OaDiscussionRespVO>>({ url: '/oa/discussion/page', params })
}

/** 查询管理范围内的讨论分页 */
export const getDiscussionManagePage = (params: OaDiscussionPageReqVO) => {
  return request.get<PageResult<OaDiscussionRespVO>>({ url: '/oa/discussion/manage-page', params })
}

/** 查询讨论详情 */
export const getDiscussion = (id: number, visit = false) => {
  return request.get<OaDiscussionRespVO>({ url: '/oa/discussion/get', params: { id, visit } })
}

/** 新增讨论 */
export const createDiscussion = (data: OaDiscussionSaveReqVO) => {
  return request.post<number>({ url: '/oa/discussion/create', data })
}

/** 更新讨论 */
export const updateDiscussion = (data: OaDiscussionSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/discussion/update', data })
}

/** 删除讨论 */
export const deleteDiscussion = (id: number) => {
  return request.delete<boolean>({ url: '/oa/discussion/delete', params: { id } })
}
