import type { HrmEmployeeCertificateRespVO } from '@/api/hrm/employee/certificate'
import request from '@/config/axios'

/** 获得当前员工的证书列表 */
export const getEmployeeCertificateList = async () => {
  return await request.get<HrmEmployeeCertificateRespVO[]>({
    url: '/hrm/portal/employee/certificate/list'
  })
}
