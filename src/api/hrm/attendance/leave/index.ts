import request from '@/config/axios'

/** HRM 考勤请假 VO */
export interface HrmAttendanceLeaveRespVO {
  id?: number // 请假记录编号
  employeeId?: number // 员工编号
  employeeName?: string // 员工姓名
  jobNumber?: string // 工号
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  postName?: string // 职位名称
  type: string // 请假类型
  startTime?: Date // 请假开始时间
  endTime?: Date // 请假结束时间
  day: number // 请假天数
  reason?: string // 请假事由
  remark?: string // 备注
  approvalStatus?: number // 审批状态
  processInstanceId?: string // 流程实例编号
  approvalTime?: Date // 审批时间
  approvalReason?: string // 审批意见
  createTime?: Date // 创建时间
}

/** HRM 请假记录分页 Request VO */
export interface HrmAttendanceLeavePageReqVO extends PageParam {
  employeeId?: number // 员工编号
  deptIds?: number[] // 部门编号数组
  employeeKeyword?: string // 员工姓名或工号
  types?: string[] // 请假类型数组
  startTime?: string[] // 开始时间
  approvalStatus?: number // 审批状态
  sortingFields?: { field: string; order: string }[] // 排序字段
}

/** 查询请假分页 */
export const getAttendanceLeavePage = async (params: HrmAttendanceLeavePageReqVO) => {
  return await request.get<PageResult<HrmAttendanceLeaveRespVO>>({
    url: '/hrm/attendance/leave/page',
    params
  })
}

/** 导出请假记录 Excel */
export const exportAttendanceLeave = async (params: HrmAttendanceLeavePageReqVO) => {
  return await request.download({ url: '/hrm/attendance/leave/export-excel', params })
}

/** 查询请假记录 */
export const getAttendanceLeave = async (id: number) => {
  return await request.get<HrmAttendanceLeaveRespVO>({
    url: '/hrm/attendance/leave/get?id=' + id
  })
}
