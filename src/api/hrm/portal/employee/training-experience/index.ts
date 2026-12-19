import type { HrmEmployeeTrainingExperienceRespVO } from '@/api/hrm/employee/training-experience'
import request from '@/config/axios'

/** 获得当前员工的培训经历列表 */
export const getEmployeeTrainingExperienceList = async () => {
  return await request.get<HrmEmployeeTrainingExperienceRespVO[]>({
    url: '/hrm/portal/employee/training-experience/list'
  })
}
