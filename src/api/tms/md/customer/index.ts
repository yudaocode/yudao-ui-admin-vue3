import request from '@/config/axios'

/** TMS 货主新增/修改 Request VO */
export interface TmsCustomerSaveReqVO {
  id?: number // 编号
  code?: string // 货主编码
  name: string // 货主名称
  shortName?: string // 简称
  taxNo?: string // 税号
  contactName?: string // 主联系人
  contactMobile?: string // 联系手机
  settlementMethod: number // 默认结算方式，参见 TmsSettlementMethodEnum 枚举
  accountPeriodDays?: number // 账期天数
  creditLimit?: number // 授信额度，单位：分；空为不控制
  principalUserId?: number // 负责业务员
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** TMS 货主修改状态 Request VO */
export interface TmsCustomerUpdateStatusReqVO {
  id: number // 编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** TMS 货主 Response VO */
export interface TmsCustomerRespVO {
  id: number // 编号
  code: string // 货主编码
  name: string // 货主名称
  shortName?: string // 简称
  taxNo?: string // 税号
  contactName?: string // 主联系人
  contactMobile?: string // 联系手机
  settlementMethod: number // 默认结算方式，参见 TmsSettlementMethodEnum 枚举
  accountPeriodDays: number // 账期天数
  creditLimit?: number // 授信额度，单位：分
  principalUserId?: number // 负责业务员
  principalUserName?: string // 负责业务员名称
  status: number // 状态，参见 CommonStatusEnum 枚举
  partyUserCount?: number // 绑定账号数
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** TMS 货主分页 Request VO */
export interface TmsCustomerPageReqVO extends PageParam {
  keyword?: string // 名称或编码
  contactMobile?: string // 联系手机
  settlementMethod?: number // 默认结算方式，参见 TmsSettlementMethodEnum 枚举
  principalUserId?: number // 负责业务员
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 新增货主 */
export const createCustomer = async (data: TmsCustomerSaveReqVO) => {
  return await request.post<number>({ url: '/tms/customer/create', data })
}

/** 更新货主 */
export const updateCustomer = async (data: TmsCustomerSaveReqVO) => {
  return await request.put<boolean>({ url: '/tms/customer/update', data })
}

/** 更新货主状态 */
export const updateCustomerStatus = async (data: TmsCustomerUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/tms/customer/update-status', data })
}

/** 删除货主 */
export const deleteCustomer = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/customer/delete', params: { id } })
}

/** 查询货主 */
export const getCustomer = async (id: number) => {
  return await request.get<TmsCustomerRespVO | null>({ url: '/tms/customer/get', params: { id } })
}

/** 查询货主分页 */
export const getCustomerPage = async (params: TmsCustomerPageReqVO) => {
  return await request.get<PageResult<TmsCustomerRespVO>>({ url: '/tms/customer/page', params })
}

/** 查询货主精简列表 */
export const getSimpleCustomerList = async (keyword?: string, status?: number) => {
  return await request.get<TmsCustomerRespVO[]>({
    url: '/tms/customer/simple-list',
    params: { status, keyword }
  })
}

/** 导出货主 Excel */
export const exportCustomer = async (params: TmsCustomerPageReqVO) => {
  return await request.download<Blob>({ url: '/tms/customer/export-excel', params })
}
