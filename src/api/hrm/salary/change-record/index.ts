import type { HrmSalaryOptionValueVO } from '../config/option'
import request from '@/config/axios'

/** 员工调薪记录 VO */
export interface HrmSalaryChangeRecordRespVO {
  id?: number // 记录编号
  employeeId?: number // 员工编号
  recordType?: number // 记录类型
  changeReason?: number // 调整原因
  effectTime?: Date // 生效日期
  beforeTotal?: number // 调整前正式工资
  afterTotal?: number // 调整后正式工资
  probationBeforeTotal?: number // 调整前试用期工资
  probationAfterTotal?: number // 调整后试用期工资
  status?: number // 状态
  remark?: string // 备注
  salaryOptions?: HrmSalaryOptionValueVO[] // 薪资项列表
  probationSalaryOptions?: HrmSalaryOptionValueVO[] // 试用期薪资项列表
  createTime?: Date // 创建时间
}

/** 查询员工调薪记录 */
export const getSalaryChangeRecord = async (id: number) => {
  return await request.get<HrmSalaryChangeRecordRespVO>({
    url: '/hrm/salary/change-record/get',
    params: { id }
  })
}

/** 查询员工调薪记录列表 */
export const getSalaryChangeRecordList = async (employeeId: number) => {
  return await request.get<HrmSalaryChangeRecordRespVO[]>({
    url: '/hrm/salary/change-record/list',
    params: { employeeId }
  })
}

/** 取消员工调薪记录 */
export const cancelSalaryChangeRecord = async (id: number) => {
  return await request.put<boolean>({
    url: '/hrm/salary/change-record/cancel',
    params: { id }
  })
}

/** 删除员工调薪记录 */
export const deleteSalaryChangeRecord = async (id: number) => {
  return await request.delete<boolean>({
    url: '/hrm/salary/change-record/delete',
    params: { id }
  })
}
