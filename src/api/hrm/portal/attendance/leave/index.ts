import type { HrmAttendanceLeaveRespVO } from '@/api/hrm/attendance/leave'
import request from '@/config/axios'

export type { HrmAttendanceLeaveRespVO } from '@/api/hrm/attendance/leave'

/** HRM 员工请假申请创建 VO */
export interface HrmAttendanceLeaveCreateReqVO {
  type?: string // 请假类型
  startTime?: Date // 请假开始时间
  endTime?: Date // 请假结束时间
  day?: number // 请假天数
  reason?: string // 请假事由
  remark?: string // 备注
}

/** 查询我的请假申请列表 */
export const getMyAttendanceLeaveList = async () => {
  return await request.get<HrmAttendanceLeaveRespVO[]>({
    url: '/hrm/portal/attendance/leave/list'
  })
}

/** 新增我的请假申请 */
export const createMyAttendanceLeave = async (data: HrmAttendanceLeaveCreateReqVO) => {
  return await request.post<number>({
    url: '/hrm/portal/attendance/leave/create',
    data
  })
}

/** 取消我的请假申请 */
export const cancelMyAttendanceLeave = async (id: number, reason: string) => {
  return await request.put<boolean>({
    url: '/hrm/portal/attendance/leave/cancel',
    data: { id, reason }
  })
}
