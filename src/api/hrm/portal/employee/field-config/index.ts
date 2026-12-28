import type { HrmEmployeeFieldConfigRespVO } from '@/api/hrm/employee/config'
import request from '@/config/axios'

/** 查询当前员工的档案字段配置列表 */
export const getEmployeeFieldConfigList = async () => {
  return await request.get<HrmEmployeeFieldConfigRespVO[]>({
    url: '/hrm/portal/employee/field-config/list'
  })
}
