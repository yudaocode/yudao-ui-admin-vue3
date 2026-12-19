import type { HrmEmployeeQuitInfoRespVO } from '@/api/hrm/employee/quit-info'
import request from '@/config/axios'

/** 获得当前员工的离职信息 */
export const getEmployeeQuitInfo = async () => {
  return await request.get<HrmEmployeeQuitInfoRespVO>({
    url: '/hrm/portal/employee/quit-info/get'
  })
}
