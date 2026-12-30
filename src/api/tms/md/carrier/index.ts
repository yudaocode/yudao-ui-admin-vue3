import request from '@/config/axios'

/** TMS 承运商新增/修改 Request VO */
export interface TmsCarrierSaveReqVO {
  id?: number // 编号
  code?: string // 承运商编码
  name: string // 承运商名称
  carrierType: number // 类型，字典 tms_carrier_type
  taxNo?: string // 统一社会信用代码
  contactName: string // 联系人
  contactMobile: string // 联系手机
  settlementMethod: number // 默认结算方式，参见 TmsSettlementMethodEnum 枚举
  accountPeriodDays?: number // 账期天数
  bankAccountName?: string // 收款户名
  bankName?: string // 开户行及支行
  bankAccount?: string // 收款账号
  remark?: string // 备注
}

/** TMS 承运商修改状态 Request VO */
export interface TmsCarrierUpdateStatusReqVO {
  id: number // 编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** TMS 承运商 Response VO */
export interface TmsCarrierRespVO {
  id: number // 编号
  code: string // 承运商编码
  name: string // 承运商名称
  carrierType: number // 类型，字典 tms_carrier_type
  taxNo?: string // 统一社会信用代码
  contactName: string // 联系人
  contactMobile: string // 联系手机
  settlementMethod: number // 默认结算方式，参见 TmsSettlementMethodEnum 枚举
  accountPeriodDays: number // 账期天数
  bankAccountName?: string // 收款户名
  bankName?: string // 开户行及支行
  bankAccount?: string // 收款账号
  status: number // 状态，参见 CommonStatusEnum 枚举
  vehicleCount?: number // 名下车辆数
  driverCount?: number // 名下司机数
  certState?: number // 资质状态，参见 TmsCertStateEnum 枚举
  certRemainDays?: number // 资质剩余天数，过期为负数
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** TMS 承运商分页 Request VO */
export interface TmsCarrierPageReqVO extends PageParam {
  keyword?: string // 名称或编码
  carrierType?: number // 类型，字典 tms_carrier_type
  contactMobile?: string // 联系手机
  settlementMethod?: number // 默认结算方式，参见 TmsSettlementMethodEnum 枚举
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 新增承运商 */
export const createCarrier = async (data: TmsCarrierSaveReqVO) => {
  return await request.post<number>({ url: '/tms/carrier/create', data })
}

/** 更新承运商 */
export const updateCarrier = async (data: TmsCarrierSaveReqVO) => {
  return await request.put<boolean>({ url: '/tms/carrier/update', data })
}

/** 更新承运商状态 */
export const updateCarrierStatus = async (data: TmsCarrierUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/tms/carrier/update-status', data })
}

/** 删除承运商 */
export const deleteCarrier = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/carrier/delete', params: { id } })
}

/** 查询承运商 */
export const getCarrier = async (id: number) => {
  return await request.get<TmsCarrierRespVO | null>({ url: '/tms/carrier/get', params: { id } })
}

/** 查询承运商分页 */
export const getCarrierPage = async (params: TmsCarrierPageReqVO) => {
  return await request.get<PageResult<TmsCarrierRespVO>>({ url: '/tms/carrier/page', params })
}

/** 查询承运商精简列表 */
export const getSimpleCarrierList = async () => {
  return await request.get<TmsCarrierRespVO[]>({ url: '/tms/carrier/simple-list' })
}

/** 导出承运商 Excel */
export const exportCarrier = async (params: TmsCarrierPageReqVO) => {
  return await request.download<Blob>({ url: '/tms/carrier/export-excel', params })
}
