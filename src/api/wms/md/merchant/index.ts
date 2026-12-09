import request from '@/config/axios'

/** WMS 往来企业分页 Request VO */
export interface WmsMerchantPageReqVO extends PageParam {
  code?: string // 往来企业编号
  name?: string // 往来企业名称
  type?: number // 往来企业类型，参见 WmsMerchantTypeEnum 枚举
  types?: number[] // 往来企业类型数组，参见 WmsMerchantTypeEnum 枚举
}

/** WMS 往来企业列表 Request VO */
export interface WmsMerchantListReqVO {
  code?: string // 往来企业编号
  name?: string // 往来企业名称
  type?: number // 往来企业类型，参见 WmsMerchantTypeEnum 枚举
  types?: number[] // 往来企业类型数组，参见 WmsMerchantTypeEnum 枚举
}

/** WMS 往来企业创建/更新 Request VO */
export interface WmsMerchantSaveReqVO {
  id?: number // 编号
  code: string // 往来企业编号
  name: string // 往来企业名称
  type: number // 往来企业类型，参见 WmsMerchantTypeEnum 枚举
  level?: string // 级别
  bankName?: string // 开户行
  bankAccount?: string // 银行账户
  address?: string // 地址
  mobile?: string // 手机号
  telephone?: string // 座机号
  contact?: string // 联系人
  email?: string // Email
  remark?: string // 备注
}

/** WMS 往来企业 Response VO */
export interface WmsMerchantRespVO {
  id: number // 编号
  code: string // 往来企业编号
  name: string // 往来企业名称
  type: number // 往来企业类型，参见 WmsMerchantTypeEnum 枚举
  level?: string // 级别
  bankName?: string // 开户行
  bankAccount?: string // 银行账户
  address?: string // 地址
  mobile?: string // 手机号
  telephone?: string // 座机号
  contact?: string // 联系人
  email?: string // Email
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询往来企业分页 */
export const getMerchantPage = async (params: WmsMerchantPageReqVO) => {
  return await request.get<PageResult<WmsMerchantRespVO[]>>({ url: '/wms/merchant/page', params })
}

/** 查询往来企业精简列表 */
export const getSimpleMerchantList = async (params?: WmsMerchantListReqVO) => {
  return await request.get<WmsMerchantRespVO[]>({ url: '/wms/merchant/simple-list', params })
}

/** 查询往来企业 */
export const getMerchant = async (id: number) => {
  return await request.get<WmsMerchantRespVO>({ url: '/wms/merchant/get?id=' + id })
}

/** 新增往来企业 */
export const createMerchant = async (data: WmsMerchantSaveReqVO) => {
  return await request.post<number>({ url: '/wms/merchant/create', data })
}

/** 更新往来企业 */
export const updateMerchant = async (data: WmsMerchantSaveReqVO) => {
  return await request.put<boolean>({ url: '/wms/merchant/update', data })
}

/** 删除往来企业 */
export const deleteMerchant = async (id: number) => {
  return await request.delete<boolean>({ url: '/wms/merchant/delete?id=' + id })
}

/** 导出往来企业 Excel */
export const exportMerchant = async (params: WmsMerchantPageReqVO) => {
  return await request.download({ url: '/wms/merchant/export-excel', params })
}
