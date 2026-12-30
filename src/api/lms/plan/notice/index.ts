import request from '@/config/axios'

/** LMS 计划公告分页 Request VO */
export interface LmsPlanNoticePageReqVO extends PageParam {
  planId: number // 计划编号
  title?: string // 公告标题，模糊匹配
}

/** LMS 计划公告新增/修改 Request VO */
export interface LmsPlanNoticeSaveReqVO {
  id?: number // 公告编号
  planId: number // 计划编号
  title: string // 公告标题
  content: string // 公告内容
  top?: boolean // 是否置顶
  sendNotify?: boolean // 是否同步站内信广播，仅新增时生效
}

/** LMS 计划公告 Response VO */
export interface LmsPlanNoticeRespVO {
  id: number // 公告编号
  planId: number // 计划编号
  title: string // 公告标题
  content: string // 公告内容
  top: boolean // 是否置顶
  sendNotify: boolean // 是否已同步站内信广播
  notifyCount: number // 广播触达人数
  publisherUserId: number // 发布人用户编号
  publisherUserNickname?: string // 发布人昵称
  createTime: Date // 发布时间
}

/** 查询计划公告分页 */
export const getPlanNoticePage = async (params: LmsPlanNoticePageReqVO) => {
  return await request.get<PageResult<LmsPlanNoticeRespVO>>({
    url: '/lms/plan/notice/page',
    params
  })
}

/** 发布计划公告 */
export const createPlanNotice = async (data: LmsPlanNoticeSaveReqVO) => {
  return await request.post<number>({ url: '/lms/plan/notice/create', data })
}

/** 更新计划公告 */
export const updatePlanNotice = async (data: LmsPlanNoticeSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/plan/notice/update', data })
}

/** 更新计划公告置顶状态 */
export const updatePlanNoticeTop = async (id: number, top: boolean) => {
  return await request.put<boolean>({ url: '/lms/plan/notice/update-top', data: { id, top } })
}

/** 删除计划公告 */
export const deletePlanNotice = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/plan/notice/delete?id=' + id })
}
