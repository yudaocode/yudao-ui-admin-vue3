import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import request from '@/config/axios'

// 员工月度社保项目 VO
/** HRM 员工月度社保项目 Response VO */
export interface HrmInsuranceMonthEmployeeProjectRespVO {
  schemeProjectId?: number // 来源社保方案项目编号
  type?: number // 项目类型
  name?: string // 项目名称
  baseAmount?: number // 缴纳基数
  corporateRate?: number // 公司缴纳比例
  personalRate?: number // 个人缴纳比例
  corporateAmount?: number // 公司缴纳金额
  personalAmount?: number // 个人缴纳金额
}

// 员工月度社保 VO
/** HRM 员工月度社保 Response VO */
export interface HrmInsuranceMonthEmployeeRecordRespVO {
  id?: number // 记录编号
  monthRecordId?: number // 社保表编号
  employeeId?: number // 员工编号
  employeeName?: string // 员工姓名
  jobNumber?: string // 工号
  sex?: number // 性别
  age?: number // 年龄
  mobile?: string // 手机号
  idNumber?: string // 证件号码
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  postName?: string // 职位名称
  entryStatus?: number // 入职状态
  employeeStatus?: number // 员工状态
  entryTime?: Date // 入职时间
  schemeId?: number // 社保方案编号
  schemeName?: string // 社保方案名称
  areaId?: number // 参保地区编号
  areaName?: string // 参保地区
  houseType?: string // 户籍类型
  schemeType?: number // 社保方案类型，参见 HrmInsuranceSchemeTypeEnum 枚举
  socialSecurityNumber?: string // 个人社保号
  accumulationFundNumber?: string // 个人公积金号
  year?: number // 年份
  month?: number // 月份
  personalInsuranceAmount?: number // 个人社保金额
  personalProvidentFundAmount?: number // 个人公积金金额
  corporateInsuranceAmount?: number // 公司社保金额
  corporateProvidentFundAmount?: number // 公司公积金金额
  status?: number // 参保状态
  socialSecurityProjectList: HrmInsuranceMonthEmployeeProjectRespVO[] // 社保项目
  providentFundProjectList: HrmInsuranceMonthEmployeeProjectRespVO[] // 公积金项目
  createTime?: Date // 创建时间
}

// 员工月度社保项目调整 Request VO
/** HRM 员工月度社保项目调整 Request VO */
export interface InsuranceMonthEmployeeProjectUpdateReqVO {
  schemeProjectId: number // 社保方案项目编号
  baseAmount?: number // 缴纳基数
  corporateAmount?: number // 公司缴纳金额
  personalAmount?: number // 个人缴纳金额
}

// 修改员工月度社保项目 Request VO
/** HRM 员工月度社保项目修改 Request VO */
export interface HrmInsuranceMonthEmployeeRecordUpdateReqVO {
  id: number // 员工月度社保记录编号
  schemeId: number // 社保方案编号
  projects: InsuranceMonthEmployeeProjectUpdateReqVO[] // 社保项目列表
}

// 员工停止参保 Request VO
/** HRM 员工停止参保 Request VO */
export interface HrmInsuranceMonthEmployeeRecordStopListReqVO {
  ids: number[] // 员工月度社保记录编号列表
}

// 添加参保人员 Request VO
/** HRM 添加参保人员 Request VO */
export interface HrmInsuranceMonthEmployeeRecordCreateListReqVO {
  monthRecordId: number // 月度社保表编号
  employeeIds: number[] // 员工编号列表
}

/** HRM 员工月度社保分页 Request VO */
export interface HrmInsuranceMonthEmployeeRecordPageReqVO extends PageParam {
  monthRecordId?: number // 月度社保表编号
  employeeId?: number // 员工编号
  employeeName?: string // 员工姓名
  schemeId?: number // 社保方案编号
  areaId?: number // 参保地区编号
  status?: number // 参保状态
}

/** 查询员工月度社保分页 */
export const getInsuranceMonthEmployeeRecordPage = async (
  params: HrmInsuranceMonthEmployeeRecordPageReqVO
) => {
  return await request.get<PageResult<HrmInsuranceMonthEmployeeRecordRespVO>>({
    url: '/hrm/insurance/month-employee-record/page',
    params
  })
}

/** 查询员工月度社保详情 */
export const getInsuranceMonthEmployeeRecord = async (id: number) => {
  return await request.get<HrmInsuranceMonthEmployeeRecordRespVO | null>({
    url: '/hrm/insurance/month-employee-record/get?id=' + id
  })
}

/** 更新员工月度参保项目 */
export const updateInsuranceMonthEmployeeRecord = async (
  data: HrmInsuranceMonthEmployeeRecordUpdateReqVO
) => {
  return await request.put<boolean>({
    url: '/hrm/insurance/month-employee-record/update',
    data
  })
}

/** 停止员工月度参保 */
export const stopInsuranceMonthEmployeeRecordList = async (
  data: HrmInsuranceMonthEmployeeRecordStopListReqVO
) => {
  return await request.put<boolean>({
    url: '/hrm/insurance/month-employee-record/stop-list',
    data
  })
}

/** 添加月度参保人员 */
export const createInsuranceMonthEmployeeRecordList = async (
  data: HrmInsuranceMonthEmployeeRecordCreateListReqVO
) => {
  return await request.post<boolean>({
    url: '/hrm/insurance/month-employee-record/create-list',
    data
  })
}

/** 查询本月未参保员工 */
export const getUninsuredEmployeeList = async (monthRecordId: number) => {
  return await request.get<HrmEmployeeRespVO[]>({
    url:
      '/hrm/insurance/month-employee-record/uninsured-employee-list?monthRecordId=' + monthRecordId
  })
}
