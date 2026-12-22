import type { HrmSalaryOptionValueVO } from '../../config/option'
import request from '@/config/axios'

/** 员工月度工资 VO */
export interface HrmSalaryMonthEmployeeRecordRespVO {
  id?: number // 编号
  monthRecordId?: number // 工资表编号
  employeeId?: number // 员工编号
  year?: number // 年份
  month?: number // 月份
  employeeName?: string // 员工姓名
  jobNumber?: string // 工号
  deptId?: number // 部门编号
  deptName?: string // 部门
  postName?: string // 职位名称
  actualWorkDay?: number // 计薪出勤天数
  needWorkDay?: number // 应出勤天数
  expectedPaySalary?: number // 应发工资
  taxableSalary?: number // 应税工资
  personalTax?: number // 个人所得税
  realPaySalary?: number // 实发工资
  performanceCoefficient?: number // 绩效系数
  optionValues?: HrmSalaryOptionValueVO[] // 薪资项值列表
}

/** HRM 员工工资项修改 Request VO */
export interface HrmSalaryMonthEmployeeRecordUpdateReqVO {
  id?: number // 员工月度工资记录编号
  optionValues?: HrmSalaryOptionValueVO[] // 薪资项值列表
}

/** 绩效系数查询 Request VO */
export interface HrmSalaryPerformanceCoefficientReqVO {
  year: number // 年份
  month: number // 月份
  employeeIds?: number[] // 员工编号列表
}

/** HRM 员工工资表分页 Request VO */
export interface HrmSalaryMonthEmployeeRecordPageReqVO extends PageParam {
  monthRecordId?: number // 工资表编号
  employeeId?: number // 员工编号
  employeeName?: string // 员工姓名
  jobNumber?: string // 工号
  deptId?: number // 部门编号
  employeeChangeType?: number // 员工异动类型，参见 HrmSalaryEmployeeChangeTypeEnum 枚举
  employeeIds?: number[] // 员工编号列表
}

/** HRM 员工月度工资分页 Request VO */
export interface HrmSalaryEmployeeMonthRecordPageReqVO extends PageParam {
  employeeId?: number // 员工编号
  monthRecordStatus?: number // 月度工资表状态，参见 HrmSalaryMonthRecordStatusEnum 枚举
}

/** 批量修改员工月度工资 */
export const updateSalaryMonthEmployeeRecordList = async (
  data: HrmSalaryMonthEmployeeRecordUpdateReqVO[]
) => {
  return await request.put<boolean>({
    url: '/hrm/salary/month-employee-record/update-list',
    data
  })
}

/** 查询员工月度工资分页 */
export const getSalaryMonthEmployeeRecordPage = async (
  params: HrmSalaryMonthEmployeeRecordPageReqVO
) => {
  return await request.get<PageResult<HrmSalaryMonthEmployeeRecordRespVO>>({
    url: '/hrm/salary/month-employee-record/page',
    params
  })
}

/** 获得指定员工的月度工资分页 */
export const getSalaryEmployeeMonthRecordPage = async (
  params: HrmSalaryEmployeeMonthRecordPageReqVO
) => {
  return await request.get<PageResult<HrmSalaryMonthEmployeeRecordRespVO>>({
    url: '/hrm/salary/month-employee-record/employee-page',
    params
  })
}

/** 查询员工月度工资列表 */
export const getSalaryMonthEmployeeRecordList = async (params: {
  monthRecordId: number
  employeeId?: number
  employeeName?: string
  jobNumber?: string
  deptId?: number
  employeeChangeType?: number
}) => {
  return await request.get<HrmSalaryMonthEmployeeRecordRespVO[]>({
    url: '/hrm/salary/month-employee-record/list',
    params
  })
}

/** 获得月度工资员工变动数量 */
export const getSalaryMonthEmployeeChangeCount = async (
  params: HrmSalaryMonthEmployeeRecordPageReqVO
) => {
  return await request.get<Record<number, number>>({
    url: '/hrm/salary/month-employee-record/change-count',
    params
  })
}

/** 获得绩效系数列表 */
export const getSalaryPerformanceCoefficients = async (
  data: HrmSalaryPerformanceCoefficientReqVO
) => {
  return await request.post<Record<number, number>>({
    url: '/hrm/salary/month-employee-record/performance-coefficients',
    data
  })
}
