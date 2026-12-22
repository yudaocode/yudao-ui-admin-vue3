import request from '@/config/axios'

/** OA 日程 Response VO */
export interface OaScheduleRespVO {
  id: number // 日程编号
  creator?: string // 创建人用户编号
  creatorName?: string // 创建人用户昵称
  creatorDeptName?: string // 发布人部门名称
  type: number // 日程类型
  priority: number // 优先级
  title: string // 标题
  description?: string // 描述
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  remind: boolean // 是否提醒
  participantUserIds?: number[] // 参与人用户编号列表
  participantUserNames?: string[] // 参与人用户昵称列表
  createTime?: Date // 创建时间
  participants?: {
    userId: number // 参与人用户编号
    userName: string // 参与人用户昵称
    readStatus: boolean // 是否已读
    readTime?: Date // 首次阅读时间
  }[] // 参与人阅读信息，仅详情返回
}

/** OA 日程新增/修改 Request VO */
export interface OaScheduleSaveReqVO {
  id?: number // 日程编号
  type: number // 日程类型
  priority: number // 优先级
  title: string // 标题
  description?: string // 描述
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  remind: boolean // 是否提醒
  participantUserIds?: number[] // 参与人用户编号列表
}

/** OA 日程分页 Request VO */
export interface OaSchedulePageReqVO extends PageParam {
  includeMine?: boolean // 是否包含我的日程
  includeReceived?: boolean // 是否包含共享给我的日程
  title?: string // 标题
  type?: number // 日程类型
  priority?: number // 优先级
  startTime?: string[] // 开始时间范围
  overlapTime?: string[] // 日历显示时间范围，查询与该范围相交的日程
}

/** 查询所选范围内的日程分页 */
export const getSchedulePage = (params: OaSchedulePageReqVO) => {
  return request.get<PageResult<OaScheduleRespVO>>({ url: '/oa/schedule/page', params })
}

/** 查询我的日程分页 */
export const getMySchedulePage = (params: OaSchedulePageReqVO) => {
  return request.get<PageResult<OaScheduleRespVO>>({ url: '/oa/schedule/my-page', params })
}

/** 查询共享给我的日程分页 */
export const getReceivedSchedulePage = (params: OaSchedulePageReqVO) => {
  return request.get<PageResult<OaScheduleRespVO>>({ url: '/oa/schedule/received-page', params })
}

/** 查询日程详情 */
export const getSchedule = (id: number) => {
  return request.get<OaScheduleRespVO>({ url: '/oa/schedule/get', params: { id } })
}

/** 标记本人已阅读日程 */
export const updateScheduleReadStatus = (id: number) => {
  return request.put<boolean>({ url: '/oa/schedule/update-read-status', params: { id } })
}

/** 新增日程 */
export const createSchedule = (data: OaScheduleSaveReqVO) => {
  return request.post<number>({ url: '/oa/schedule/create', data })
}

/** 更新日程 */
export const updateSchedule = (data: OaScheduleSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/schedule/update', data })
}

/** 删除日程 */
export const deleteSchedule = (id: number) => {
  return request.delete<boolean>({ url: '/oa/schedule/delete', params: { id } })
}
