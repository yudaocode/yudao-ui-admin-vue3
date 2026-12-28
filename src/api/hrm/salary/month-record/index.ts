import type { HrmSalaryOptionValueVO, HrmSalaryOptionRespVO } from '../config/option'
import request from '@/config/axios'

// 月度工资表 VO
/** HRM 月度工资表 Response VO */
export interface HrmSalaryMonthRecordRespVO {
  id?: number // 编号
  title?: string // 标题
  year?: number // 年份
  month?: number // 月份
  employeeCount?: number // 员工数量
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  expectedPaySalary?: number // 应发工资
  personalInsuranceAmount?: number // 个人社保金额
  personalProvidentFundAmount?: number // 个人公积金金额
  personalTax?: number // 个人所得税
  realPaySalary?: number // 实发工资
  corporateInsuranceAmount?: number // 公司社保金额
  corporateProvidentFundAmount?: number // 公司公积金金额
  status?: number // 工资表状态
  optionHeaders?: HrmSalaryOptionRespVO[] // 薪资项表头
  createTime?: Date // 创建时间
}

// 薪资核算就绪员工 VO
/** HRM 薪资核算准备员工 Response VO */
export interface SalaryPayrollReadinessEmployeeVO {
  employeeId?: number // 员工编号
  employeeName?: string // 员工姓名
  jobNumber?: string // 工号
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  postName?: string // 职位名称
  entryStatus?: number // 入职状态
  status?: number // 员工状态
  entryTime?: Date // 入职时间
}

// 薪资核算就绪状态 VO
/** HRM 薪资核算准备 Response VO */
export interface HrmSalaryPayrollReadinessRespVO {
  monthRecordId?: number // 工资表编号
  title?: string // 标题
  year?: number // 年份
  month?: number // 月份
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  socialSecurityYearMonth?: string // 社保年月
  payrollEmployeeCount?: number // 计薪员工人数
  salaryEmployeeCount?: number // 已定薪员工人数
  noSalaryEmployeeCount?: number // 未定薪员工人数
  noSalaryGroupEmployeeCount?: number // 未分配薪资组员工人数
  changeEmployeeCount?: number // 异动员工人数
  changeTypeCountMap?: Record<number, number> // 变更类型数量映射
  noSalaryEmployees?: SalaryPayrollReadinessEmployeeVO[] // 未定薪员工列表
  noSalaryGroupEmployees?: SalaryPayrollReadinessEmployeeVO[] // 未分配薪资组员工列表
}

/** HRM 员工工资列表 Request VO */
export interface HrmSalaryMonthEmployeeRecordListReqVO {
  monthRecordId?: number // 工资表编号
  employeeId?: number // 员工编号
  employeeName?: string // 员工姓名
  jobNumber?: string // 工号
  deptId?: number // 部门编号
  employeeChangeType?: number // 员工异动类型，参见 HrmSalaryEmployeeChangeTypeEnum 枚举
}

/** HRM 月度工资表分页 Request VO */
export interface HrmSalaryMonthRecordPageReqVO extends PageParam {
  year?: number // 年份
  month?: number // 月份
  status?: number // 核算状态，参见 HrmSalaryMonthRecordStatusEnum 枚举
}

/** 创建下月工资表 */
export const createNextSalaryMonthRecord = async () => {
  return await request.post<number>({ url: '/hrm/salary/month-record/create-next' })
}

/** 核算月度工资表 */
export const computeSalaryMonthRecord = async (id: number) => {
  return await request.post<boolean>({ url: '/hrm/salary/month-record/compute?id=' + id })
}

/** 导入并核算月度工资表 */
export const computeSalaryMonthRecordWithImport = async (data: FormData) => {
  return await request.upload<boolean>({ url: '/hrm/salary/month-record/compute-import', data })
}

/** 删除月度工资表 */
export const deleteSalaryMonthRecord = async (id: number) => {
  return await request.delete<boolean>({ url: '/hrm/salary/month-record/delete?id=' + id })
}

/** 查询月度工资表分页 */
export const getSalaryMonthRecordPage = async (params: HrmSalaryMonthRecordPageReqVO) => {
  return await request.get<PageResult<HrmSalaryMonthRecordRespVO>>({
    url: '/hrm/salary/month-record/page',
    params
  })
}

/** 查询月度工资表 */
export const getSalaryMonthRecord = async (id: number) => {
  return await request.get<HrmSalaryMonthRecordRespVO>({
    url: '/hrm/salary/month-record/get?id=' + id
  })
}

/** 获得最近月度工资表 */
export const getLastSalaryMonthRecord = async () => {
  return await request.get<HrmSalaryMonthRecordRespVO>({ url: '/hrm/salary/month-record/last' })
}

/** 获得薪资核算就绪状态 */
export const getSalaryPayrollReadiness = async (monthRecordId?: number) => {
  return await request.get<HrmSalaryPayrollReadinessRespVO | null>({
    url: '/hrm/salary/month-record/payroll-readiness',
    params: { monthRecordId }
  })
}

/** 导入薪资考勤数据 */
export const getSalaryAttendanceImportTemplate = async (monthRecordId?: number) => {
  return await request.download({
    url: '/hrm/salary/month-record/get-attendance-import-template',
    params: { monthRecordId }
  })
}

/** 导入累计个税数据 */
export const getSalaryCumulativeTaxImportTemplate = async (monthRecordId?: number) => {
  return await request.download({
    url: '/hrm/salary/month-record/get-cumulative-tax-import-template',
    params: { monthRecordId }
  })
}

/** 导入专项附加扣除数据 */
export const getSalaryAdditionalDeductionImportTemplate = async (monthRecordId?: number) => {
  return await request.download({
    url: '/hrm/salary/month-record/get-additional-deduction-import-template',
    params: { monthRecordId }
  })
}

/** 获得月度工资薪资项汇总 */
export const getSalaryMonthOptionSummary = async (
  params: HrmSalaryMonthEmployeeRecordListReqVO
) => {
  return await request.get<HrmSalaryOptionValueVO[]>({
    url: '/hrm/salary/month-record/option-summary',
    params
  })
}
