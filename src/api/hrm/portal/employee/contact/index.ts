import type { HrmEmployeeContactRespVO } from '@/api/hrm/employee/contact'
import request from '@/config/axios'

/** 获得当前员工的联系人列表 */
export const getEmployeeContactList = async () => {
  return await request.get<HrmEmployeeContactRespVO[]>({
    url: '/hrm/portal/employee/contact/list'
  })
}
