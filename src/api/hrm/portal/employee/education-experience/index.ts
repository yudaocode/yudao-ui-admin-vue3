import request from '@/config/axios'
import type { HrmEmployeeEducationExperienceRespVO } from '@/api/hrm/employee/education-experience'

/** 获得当前员工的教育经历列表 */
export const getEmployeeEducationExperienceList = async () => {
  return await request.get<HrmEmployeeEducationExperienceRespVO[]>({
    url: '/hrm/portal/employee/education-experience/list'
  })
}
