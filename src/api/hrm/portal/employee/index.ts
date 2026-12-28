import request from '@/config/axios'

/** HRM 员工端员工档案 VO */
export interface HrmPortalEmployeeRespVO {
  id: number // 员工档案编号
  name?: string // 员工姓名
  avatar?: string // 员工头像
  jobNumber?: string // 工号
  mobile?: string // 手机号
  country?: string // 国家或地区
  nation?: string // 民族
  idType?: number // 证件类型
  idNumber?: string // 证件号码
  sex?: number // 性别
  email?: string // 邮箱
  nativePlace?: string // 籍贯
  birthday?: Date // 出生日期
  age?: number // 年龄
  address?: string // 户籍地址
  highestEducation?: number // 最高学历
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  leaderEmployeeId?: number // 直属上级员工编号
  leaderEmployeeName?: string // 直属上级员工姓名
  entryStatus?: number // 入职状态
  status?: number // 员工状态
  type?: number // 聘用形式
  entryTime?: Date // 入职时间
  entryDay: number // 入职天数
  probation?: number // 试用期，单位月
  regularTime?: Date // 转正时间
  leaveTime?: Date // 离职时间
  postName?: string // 职位名称
  postLevel?: string // 岗位职级
  workCity?: string // 工作城市
  workAddress?: string // 工作地点
  workDetailAddress?: string // 工作详细地址
  companyAgeStartTime?: Date // 司龄开始时间
  companyAge?: number // 司龄，单位年
}

/** HRM 员工端员工档案更新 Request VO */
export interface HrmPortalEmployeeUpdateReqVO {
  name?: string // 员工姓名
  mobile?: string // 手机号
  country?: string // 国家或地区
  nation?: string // 民族
  idType?: number // 证件类型
  idNumber?: string // 证件号码
  sex?: number // 性别
  email?: string // 邮箱
  nativePlace?: string // 籍贯
  birthday?: Date // 出生日期
  address?: string // 户籍地址
  highestEducation?: number // 最高学历
}

/** 获得当前账号的员工绑定状态 */
export const getEmployeeBindStatus = async () => {
  return await request.get<boolean>({
    url: '/hrm/portal/employee/get-bind-status'
  })
}

/** 查询当前员工档案 */
export const getEmployee = async () => {
  return await request.get<HrmPortalEmployeeRespVO>({ url: '/hrm/portal/employee/get' })
}

/** 更新当前员工档案 */
export const updateEmployee = async (data: HrmPortalEmployeeUpdateReqVO) => {
  return await request.put<boolean>({ url: '/hrm/portal/employee/update', data })
}
