import request from '@/config/axios'

/** HRM 员工证书 VO */
export interface HrmEmployeeCertificateRespVO {
  id?: number // 证书编号
  employeeId?: number // 员工编号
  name?: string // 证书名称
  level?: string // 证书级别
  no?: string // 证书编码
  startTime?: Date // 有效开始日期
  endTime?: Date // 有效结束日期
  issuingAuthority?: string // 发证机构
  issuingTime?: Date // 发证日期
  remark?: string // 备注
  sort?: number // 排序
  createTime?: Date // 创建时间
}

/** HRM 员工证书保存 Request VO */
export interface HrmEmployeeCertificateSaveReqVO {
  id?: number // 证书编号
  employeeId?: number // 员工编号
  name?: string // 证书名称
  level?: string // 证书级别
  no?: string // 证书编码
  startTime?: Date // 有效开始日期
  endTime?: Date // 有效结束日期
  issuingAuthority?: string // 发证机构
  issuingTime?: Date // 发证日期
  remark?: string // 备注
  sort?: number // 排序
}

/** 查询员工证书列表 */
export const getEmployeeCertificateList = async (employeeId: number) => {
  return await request.get<HrmEmployeeCertificateRespVO[]>({
    url: '/hrm/employee/certificate/list',
    params: { employeeId }
  })
}

/** 新增员工证书 */
export const createEmployeeCertificate = async (data: HrmEmployeeCertificateSaveReqVO) => {
  return await request.post<number>({ url: '/hrm/employee/certificate/create', data })
}

/** 更新员工证书 */
export const updateEmployeeCertificate = async (data: HrmEmployeeCertificateSaveReqVO) => {
  return await request.put<boolean>({ url: '/hrm/employee/certificate/update', data })
}

/** 删除员工证书 */
export const deleteEmployeeCertificate = async (id: number) => {
  return await request.delete<boolean>({
    url: '/hrm/employee/certificate/delete',
    params: { id }
  })
}
