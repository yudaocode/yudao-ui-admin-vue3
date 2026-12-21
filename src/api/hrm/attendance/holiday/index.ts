import request from '@/config/axios'

/** HRM 考勤节假日 VO */
export interface HrmAttendanceHolidayRespVO {
  id?: number // 节假日编号
  date?: Date // 日期
  type: number // 日期类型
  createTime?: Date // 创建时间
}

/** HRM 考勤节假日保存 Request VO */
export interface HrmAttendanceHolidaySaveReqVO {
  id?: number // 节假日编号
  date?: Date // 日期
  type: number // 日期类型
}

/** HRM 考勤节假日分页 Request VO */
export interface HrmAttendanceHolidayPageReqVO extends PageParam {
  date?: string[] // 日期范围
  type?: number // 节假日类型
}

/** 查询考勤节假日分页 */
export const getAttendanceHolidayPage = async (params: HrmAttendanceHolidayPageReqVO) => {
  return await request.get<PageResult<HrmAttendanceHolidayRespVO>>({
    url: '/hrm/attendance/holiday/page',
    params
  })
}

/** 获得考勤节假日详情 */
export const getAttendanceHoliday = async (id: number) => {
  return await request.get<HrmAttendanceHolidayRespVO>({
    url: '/hrm/attendance/holiday/get?id=' + id
  })
}

/** 新增考勤节假日 */
export const createAttendanceHoliday = async (data: HrmAttendanceHolidaySaveReqVO) => {
  return await request.post<number>({ url: '/hrm/attendance/holiday/create', data })
}

/** 更新考勤节假日 */
export const updateAttendanceHoliday = async (data: HrmAttendanceHolidaySaveReqVO) => {
  return await request.put<boolean>({ url: '/hrm/attendance/holiday/update', data })
}

/** 删除考勤节假日 */
export const deleteAttendanceHoliday = async (id: number) => {
  return await request.delete<boolean>({ url: '/hrm/attendance/holiday/delete?id=' + id })
}
