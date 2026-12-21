import type { HrmEmployeeEducationExperienceRespVO } from '@/api/hrm/employee/education-experience'
import request from '@/config/axios'

/** 查询当前员工的教育经历列表 */
export const getEmployeeEducationExperienceList = async () => {
  return await request.get<HrmEmployeeEducationExperienceRespVO[]>({
    url: '/hrm/portal/employee/education-experience/list'
  })
}
