import request from '@/config/axios'

/** 薪资组 VO */
export interface HrmSalaryGroupRespVO {
  id?: number // 薪资组编号
  name: string // 薪资组名称
  salaryStandard?: number // 月计薪标准
  changeRule?: string // 转正、调薪月规则
  taxRuleId?: number // 计税规则编号
  taxRuleName?: string // 计税规则名称
  deptIds?: number[] // 适用部门编号列表
  deptNames?: string[] // 适用部门名称列表
  employeeIds?: number[] // 适用员工编号列表
  employeeNames?: string[] // 适用员工名称列表
  createTime?: Date // 创建时间
}

/** HRM 薪资组保存 Request VO */
export interface HrmSalaryGroupSaveReqVO {
  id?: number // 薪资组编号
  name: string // 薪资组名称
  taxRuleId?: number // 计税规则编号
  deptIds?: number[] // 适用部门编号列表
  employeeIds?: number[] // 适用员工编号列表
}

/** HRM 薪资组分页 Request VO */
export interface HrmSalaryGroupPageReqVO extends PageParam {
  name?: string // 薪资组名称
  taxRuleId?: number // 计税规则编号
}

/** 新增薪资组 */
export const createSalaryGroup = async (data: HrmSalaryGroupSaveReqVO) => {
  return await request.post<number>({ url: '/hrm/salary/group/create', data })
}

/** 更新薪资组 */
export const updateSalaryGroup = async (data: HrmSalaryGroupSaveReqVO) => {
  return await request.put<boolean>({ url: '/hrm/salary/group/update', data })
}

/** 删除薪资组 */
export const deleteSalaryGroup = async (id: number) => {
  return await request.delete<boolean>({ url: '/hrm/salary/group/delete?id=' + id })
}

/** 获得薪资组详情 */
export const getSalaryGroup = async (id: number) => {
  return await request.get<HrmSalaryGroupRespVO>({ url: '/hrm/salary/group/get?id=' + id })
}

/** 查询薪资组分页 */
export const getSalaryGroupPage = async (params: HrmSalaryGroupPageReqVO) => {
  return await request.get<PageResult<HrmSalaryGroupRespVO>>({
    url: '/hrm/salary/group/page',
    params
  })
}

/** 查询薪资组精简列表 */
export const getSimpleSalaryGroupList = async () => {
  return await request.get<HrmSalaryGroupRespVO[]>({ url: '/hrm/salary/group/simple-list' })
}
