import request from '@/config/axios'

/** LMS 计划讨论分页 Request VO */
export interface LmsPlanDiscussionPageReqVO extends PageParam {
  planId: number // 计划编号
  keyword?: string // 关键字，匹配标题与正文
  hidden?: boolean // 是否已隐藏，为空表示全部
}

/** LMS 计划讨论发布 Request VO */
export interface LmsPlanDiscussionCreateReqVO {
  planId: number // 计划编号
  parentId?: number // 所属主题编号，为空表示发起主题
  title?: string // 主题标题，回复时为空
  content: string // 正文
  mentionUserIds?: number[] // @提及的用户编号
}

/** LMS 计划讨论 Response VO */
export interface LmsPlanDiscussionRespVO {
  id: number // 讨论编号
  planId: number // 计划编号
  parentId: number // 所属主题编号，0 表示主题
  userId: number // 发布人用户编号
  nickname?: string // 发布人昵称
  avatar?: string // 发布人头像
  title?: string // 主题标题
  content: string // 正文
  mentionUserIds?: number[] // @提及的用户编号
  mentionUserNicknames?: string[] // @提及的用户昵称
  replyCount: number // 回复数
  lastReplyTime?: Date // 最后回复时间
  top: boolean // 是否置顶
  hidden: boolean // 是否已隐藏
  createTime: Date // 发布时间
}

/** LMS 计划讨论可提及成员 Response VO */
export interface LmsPlanDiscussionMemberRespVO {
  userId: number // 用户编号
  nickname: string // 昵称
  roleLabel?: string // 班内角色，如负责人、助教、学员
}

/** 查询计划讨论主题分页 */
export const getPlanDiscussionPage = async (params: LmsPlanDiscussionPageReqVO) => {
  return await request.get<PageResult<LmsPlanDiscussionRespVO>>({
    url: '/lms/plan/discussion/page',
    params
  })
}

/** 查询计划讨论主题的回复列表 */
export const getPlanDiscussionReplyList = async (topicId: number) => {
  return await request.get<LmsPlanDiscussionRespVO[]>({
    url: '/lms/plan/discussion/reply-list',
    params: { topicId }
  })
}

/** 查询计划讨论可提及的成员列表 */
export const getPlanDiscussionMemberList = async (planId: number) => {
  return await request.get<LmsPlanDiscussionMemberRespVO[]>({
    url: '/lms/plan/discussion/member-list',
    params: { planId }
  })
}

/** 发布计划讨论主题或回复 */
export const createPlanDiscussion = async (data: LmsPlanDiscussionCreateReqVO) => {
  return await request.post<number>({ url: '/lms/plan/discussion/create', data })
}

/** 更新计划讨论置顶状态 */
export const updatePlanDiscussionTop = async (id: number, top: boolean) => {
  return await request.put<boolean>({ url: '/lms/plan/discussion/update-top', data: { id, top } })
}

/** 更新计划讨论隐藏状态 */
export const updatePlanDiscussionHidden = async (id: number, hidden: boolean) => {
  return await request.put<boolean>({
    url: '/lms/plan/discussion/update-hidden',
    data: { id, hidden }
  })
}

/** 删除计划讨论 */
export const deletePlanDiscussion = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/plan/discussion/delete?id=' + id })
}
