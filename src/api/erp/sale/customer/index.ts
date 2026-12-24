import request from '@/config/axios'

/** ERP 客户分页 Request VO */
export interface ErpCustomerPageReqVO extends PageParam {
  name?: string // 客户名称
  mobile?: string // 手机号码
  telephone?: string // 联系电话
}

/** ERP 客户 Response VO */
export interface ErpCustomerRespVO {
  id: number // 客户编号
  name: string // 客户名称
  contact?: string // 联系人
  mobile?: string // 手机号码
  telephone?: string // 联系电话
  email?: string // 电子邮箱
  fax?: string // 传真
  remark?: string // 备注
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  sort: number // 排序
  taxNo?: string // 纳税人识别号
  taxPercent?: number // 税率
  bankName?: string // 开户行
  bankAccount?: string // 开户账号
  bankAddress?: string // 开户地址
  createTime: Date // 创建时间
}

/** ERP 客户新增/修改 Request VO */
export interface ErpCustomerSaveReqVO {
  id?: number // 客户编号
  name: string // 客户名称
  contact?: string // 联系人
  mobile?: string // 手机号码
  telephone?: string // 联系电话
  email?: string // 电子邮箱
  fax?: string // 传真
  remark?: string // 备注
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  sort: number // 排序
  taxNo?: string // 纳税人识别号
  taxPercent?: number // 税率
  bankName?: string // 开户行
  bankAccount?: string // 开户账号
  bankAddress?: string // 开户地址
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[] // 创建成功的名称数组
  updateNames: string[] // 更新成功的名称数组
  failureNames: Record<string, string> // 导入失败集合，key 为名称，value 为失败原因
}

/** 查询客户分页 */
export const getCustomerPage = async (params: ErpCustomerPageReqVO) => {
  return await request.get<PageResult<ErpCustomerRespVO>>({ url: `/erp/customer/page`, params })
}

/** 查询客户精简列表 */
export const getSimpleCustomerList = async (status?: number) => {
  return await request.get<ErpCustomerRespVO[]>({
    url: `/erp/customer/simple-list`,
    params: { status }
  })
}

/** 查询客户 */
export const getCustomer = async (id: number) => {
  return await request.get<ErpCustomerRespVO>({ url: `/erp/customer/get?id=` + id })
}

/** 新增客户 */
export const createCustomer = async (data: ErpCustomerSaveReqVO) => {
  return await request.post<number>({ url: `/erp/customer/create`, data })
}

/** 更新客户 */
export const updateCustomer = async (data: ErpCustomerSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/customer/update`, data })
}

/** 删除客户 */
export const deleteCustomer = async (id: number) => {
  return await request.delete<boolean>({ url: `/erp/customer/delete?id=` + id })
}

/** 导出客户 Excel */
export const exportCustomer = async (params: ErpCustomerPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/customer/export-excel`, params })
}

/** 下载客户导入模板 */
export const importCustomerTemplate = async () => {
  return await request.download<Blob>({ url: '/erp/customer/get-import-template' })
}

/** 导入客户 */
export const importCustomer = async (file: File, updateSupport: boolean) => {
  return await request.post<ErpImportRespVO>({
    url: '/erp/customer/import',
    data: { file, updateSupport },
    headersType: 'multipart/form-data'
  })
}
