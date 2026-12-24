import request from '@/config/axios'

/** ERP 供应商分页 Request VO */
export interface ErpSupplierPageReqVO extends PageParam {
  name?: string // 供应商名称
  mobile?: string // 手机号码
  telephone?: string // 联系电话
}

/** ERP 供应商 Response VO */
export interface ErpSupplierRespVO {
  id: number // 供应商编号
  name: string // 供应商名称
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

/** ERP 供应商新增/修改 Request VO */
export interface ErpSupplierSaveReqVO {
  id?: number // 供应商编号
  name: string // 供应商名称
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

/** 查询供应商分页 */
export const getSupplierPage = async (params: ErpSupplierPageReqVO) => {
  return await request.get<PageResult<ErpSupplierRespVO>>({ url: `/erp/supplier/page`, params })
}

/** 查询供应商精简列表 */
export const getSimpleSupplierList = async (status?: number) => {
  return await request.get<ErpSupplierRespVO[]>({
    url: `/erp/supplier/simple-list`,
    params: { status }
  })
}

/** 查询供应商 */
export const getSupplier = async (id: number) => {
  return await request.get<ErpSupplierRespVO>({ url: `/erp/supplier/get?id=` + id })
}

/** 新增供应商 */
export const createSupplier = async (data: ErpSupplierSaveReqVO) => {
  return await request.post<number>({ url: `/erp/supplier/create`, data })
}

/** 更新供应商 */
export const updateSupplier = async (data: ErpSupplierSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/supplier/update`, data })
}

/** 删除供应商 */
export const deleteSupplier = async (id: number) => {
  return await request.delete<boolean>({ url: `/erp/supplier/delete?id=` + id })
}

/** 导出供应商 Excel */
export const exportSupplier = async (params: ErpSupplierPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/supplier/export-excel`, params })
}

/** 下载供应商导入模板 */
export const importSupplierTemplate = async () => {
  return await request.download<Blob>({ url: '/erp/supplier/get-import-template' })
}

/** 导入供应商 */
export const importSupplier = async (file: File, updateSupport: boolean) => {
  return await request.post<ErpImportRespVO>({
    url: '/erp/supplier/import',
    data: { file, updateSupport },
    headersType: 'multipart/form-data'
  })
}
