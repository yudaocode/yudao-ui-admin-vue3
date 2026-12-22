import request from '@/config/axios'

/** 会议室预定 Response VO */
export interface OaMeetingRoomBookingRespVO {
  id?: number // 编号
  no?: string // 预定单号
  roomId?: number // 会议室编号
  roomName?: string // 会议室名称
  roomLocation?: string // 位置
  roomType?: number // 会议室类型，字典 oa_meeting_room_type
  title?: string // 会议主题
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  moderatorUserId?: number // 主持人编号
  moderatorName?: string // 主持人姓名
  attendeeUserIds: number[] // 参会人用户编号列表
  attendeeNames?: string[] // 参会人姓名
  reminderType?: number // 会议提醒，字典 oa_meeting_room_reminder_type
  description?: string // 会议说明
  deptId?: number // 申请部门编号
  deptName?: string // 部门名称
  creatorName?: string // 申请人
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  useStatus?: number // 使用状态，字典 oa_meeting_room_use_status
  needApproval?: boolean // 提交时是否需要审批
  processInstanceId?: string // 流程实例编号
  remark?: string // 备注
  fileUrls: string[] // 附件地址列表
  createTime?: Date // 创建时间
}

/** 会议室预定新增/修改 Request VO */
export interface OaMeetingRoomBookingSaveReqVO {
  id?: number // 编号
  roomId?: number // 会议室编号
  title?: string // 会议主题
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  moderatorUserId?: number // 主持人编号
  attendeeUserIds: number[] // 参会人用户编号列表
  reminderType?: number // 会议提醒，参见 OaMeetingRoomReminderTypeEnum 枚举
  description?: string // 会议说明
  remark?: string // 备注
  fileUrls: string[] // 附件地址列表
}

/** 会议室预定分页 Request VO */
export interface OaMeetingRoomBookingPageReqVO extends PageParam {
  no?: string // 单据编号
  roomName?: string // 会议室名称
  title?: string // 会议主题
  moderatorName?: string // 主持人姓名
  deptId?: number // 申请部门编号
  status?: number // 审批状态
  useStatus?: number // 使用状态
  startTime?: string[] // 会议开始时间
  endTime?: string[] // 会议结束时间
  creator?: string // 创建人编号
  createTime?: string[] // 创建时间
}

/** 查询会议室预定分页 */
export const getMeetingRoomBookingPage = (params: OaMeetingRoomBookingPageReqVO) => {
  return request.get<PageResult<OaMeetingRoomBookingRespVO>>({
    url: '/oa/meeting-room-booking/page',
    params
  })
}

/** 查询会议室预定详情 */
export const getMeetingRoomBooking = (id: number) => {
  return request.get<OaMeetingRoomBookingRespVO>({
    url: '/oa/meeting-room-booking/get',
    params: { id }
  })
}

/** 新增会议室预定 */
export const createMeetingRoomBooking = (data: OaMeetingRoomBookingSaveReqVO) => {
  return request.post<number>({ url: '/oa/meeting-room-booking/create', data })
}

/** 更新会议室预定 */
export const updateMeetingRoomBooking = (data: OaMeetingRoomBookingSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/meeting-room-booking/update', data })
}

/** 删除会议室预定 */
export const deleteMeetingRoomBooking = (id: number) => {
  return request.delete<boolean>({ url: '/oa/meeting-room-booking/delete', params: { id } })
}

/** 提交会议室预定 */
export const submitMeetingRoomBooking = (id: number) => {
  return request.put<boolean>({ url: '/oa/meeting-room-booking/submit', params: { id } })
}

/** 取消会议室预定 */
export const cancelMeetingRoomBooking = (id: number) => {
  return request.put<boolean>({ url: '/oa/meeting-room-booking/cancel', params: { id } })
}

/** 开始使用会议室预定 */
export const startMeetingRoomBooking = (id: number) => {
  return request.put<boolean>({ url: '/oa/meeting-room-booking/start', params: { id } })
}

/** 完成使用会议室预定 */
export const finishMeetingRoomBooking = (id: number) => {
  return request.put<boolean>({ url: '/oa/meeting-room-booking/finish', params: { id } })
}

/** 查询会议室日程 */
export const getMeetingRoomBookingSchedule = (
  roomId: number,
  startTime: string,
  endTime: string
) => {
  return request.get<OaMeetingRoomBookingRespVO[]>({
    url: '/oa/meeting-room-booking/schedule',
    params: { roomId, startTime, endTime }
  })
}
