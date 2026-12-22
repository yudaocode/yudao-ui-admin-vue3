import request from '@/config/axios'

/** 会议室 Response VO */
export interface OaMeetingRoomRespVO {
  id?: number // 编号
  name?: string // 会议室名称
  location?: string // 位置
  type?: number // 会议室类型，字典 oa_meeting_room_type
  managerUserId?: number // 负责人用户编号
  managerName?: string // 负责人姓名
  managerPhone?: string // 负责人联系方式
  status?: number // 可用状态，字典 oa_meeting_room_status
  picUrl?: string // 会议室图片
  seatCount?: number // 座位数
  equipments: number[] // 设备列表，字典 oa_meeting_room_equipment
  allowBooking?: boolean // 允许预定
  needApproval?: boolean // 预定需审批
  bookingScope?: number // 可预定范围，字典 oa_meeting_room_booking_scope
  bookingUserIds: number[] // 可预定成员用户编号列表
  sort?: number // 显示顺序
  remark?: string // 备注
  fileUrls: string[] // 附件地址列表
  createTime?: Date // 创建时间
}

/** 会议室新增/修改 Request VO */
export interface OaMeetingRoomSaveReqVO {
  id?: number // 编号
  name?: string // 会议室名称
  location?: string // 位置
  type?: number // 会议室类型，参见 OaMeetingRoomTypeEnum 枚举
  managerUserId?: number // 负责人用户编号
  status?: number // 可用状态，参见 OaMeetingRoomStatusEnum 枚举
  picUrl?: string // 会议室图片
  seatCount?: number // 座位数
  equipments: number[] // 设备列表，字典 oa_meeting_room_equipment
  allowBooking?: boolean // 允许预定
  needApproval?: boolean // 预定需审批
  bookingScope?: number // 可预定范围，参见 OaMeetingRoomBookingScopeEnum 枚举
  bookingUserIds: number[] // 可预定成员用户编号列表
  sort?: number // 显示顺序
  remark?: string // 备注
  fileUrls: string[] // 附件地址列表
}

/** 会议室分页 Request VO */
export interface OaMeetingRoomPageReqVO extends PageParam {
  name?: string // 会议室名称
  location?: string // 位置
  type?: number // 类型
  status?: number // 可用状态
  managerName?: string // 负责人姓名
}

/** 查询会议室分页 */
export const getMeetingRoomPage = (params: OaMeetingRoomPageReqVO) => {
  return request.get<PageResult<OaMeetingRoomRespVO>>({ url: '/oa/meeting-room/page', params })
}

/** 查询会议室详情 */
export const getMeetingRoom = (id: number) => {
  return request.get<OaMeetingRoomRespVO>({ url: '/oa/meeting-room/get', params: { id } })
}

/** 新增会议室 */
export const createMeetingRoom = (data: OaMeetingRoomSaveReqVO) => {
  return request.post<number>({ url: '/oa/meeting-room/create', data })
}

/** 更新会议室 */
export const updateMeetingRoom = (data: OaMeetingRoomSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/meeting-room/update', data })
}

/** 删除会议室 */
export const deleteMeetingRoom = (id: number) => {
  return request.delete<boolean>({ url: '/oa/meeting-room/delete', params: { id } })
}

/** 查询可预定的会议室分页 */
export const getBookableMeetingRoomPage = (params: OaMeetingRoomPageReqVO) => {
  return request.get<PageResult<OaMeetingRoomRespVO>>({
    url: '/oa/meeting-room/bookable-page',
    params
  })
}
