import type { HrmEmployeeWorkExperienceRespVO } from '@/api/hrm/employee/work-experience'
import request from '@/config/axios'

/** 获得当前员工的工作经历列表 */
export const getEmployeeWorkExperienceList = async () => {
  return await request.get<HrmEmployeeWorkExperienceRespVO[]>({
    url: '/hrm/portal/employee/work-experience/list'
  })
}
