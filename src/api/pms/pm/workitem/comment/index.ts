import request from '@/config/axios'

/** 工作项评论新增/修改 Request VO */
export interface PmsWorkItemCommentSaveReqVO {
  id?: number // 评论编号
  workItemId: number // 工作项编号
  mainId?: number // 主评论编号，回复时传入
  replyUserId?: number // 回复对象用户编号
  content: string // 评论内容
}

/** 工作项评论 Response VO */
export interface PmsWorkItemCommentRespVO {
  id: number // 评论编号
  workItemId: number // 工作项编号
  userId: number // 评论人用户编号
  userName?: string // 评论人姓名
  mainId?: number // 主评论编号
  replyUserId?: number // 回复对象用户编号
  replyUserName?: string // 回复对象姓名
  content: string // 评论内容
  children?: PmsWorkItemCommentRespVO[] // 回复列表
  createTime: number // 创建时间
}

/** 查询工作项评论列表 */
export const getWorkItemCommentList = async (workItemId: number) => {
  return await request.get<PmsWorkItemCommentRespVO[]>({
    url: '/pms/pm/work-item-comment/list',
    params: { workItemId }
  })
}

/** 新增工作项评论 */
export const createWorkItemComment = async (data: PmsWorkItemCommentSaveReqVO) => {
  return await request.post<number>({ url: '/pms/pm/work-item-comment/create', data })
}

/** 更新工作项评论 */
export const updateWorkItemComment = async (data: PmsWorkItemCommentSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/work-item-comment/update', data })
}

/** 删除工作项评论 */
export const deleteWorkItemComment = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/pm/work-item-comment/delete', params: { id } })
}
