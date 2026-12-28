import request from '@/config/axios'

/** TMS 货主常用地址新增/修改 Request VO */
export interface TmsCustomerAddressSaveReqVO {
  id?: number // 编号
  customerId: number // 货主编号
  addressType: number // 类型，字典 tms_customer_address_type
  siteName?: string // 装卸点名称
  contactName: string // 联系人
  contactMobile: string // 联系手机
  areaId: number // 区县编号
  address: string // 详细地址
  longitude?: number // 经度 GCJ-02
  latitude?: number // 纬度 GCJ-02
  defaultStatus: boolean // 是否默认
  remark?: string // 备注
}

/** TMS 货主常用地址 Response VO */
export interface TmsCustomerAddressRespVO {
  id: number // 编号
  customerId: number // 货主编号
  addressType: number // 类型，字典 tms_customer_address_type
  siteName?: string // 装卸点名称
  contactName: string // 联系人
  contactMobile: string // 联系手机
  areaId: number // 区县编号
  areaName?: string // 地区名称
  address: string // 详细地址
  longitude?: number // 经度 GCJ-02
  latitude?: number // 纬度 GCJ-02
  defaultStatus: boolean // 是否默认
  remark?: string // 备注
}

/** 新增货主常用地址 */
export const createCustomerAddress = async (data: TmsCustomerAddressSaveReqVO) => {
  return await request.post<number>({ url: '/tms/customer-address/create', data })
}

/** 更新货主常用地址 */
export const updateCustomerAddress = async (data: TmsCustomerAddressSaveReqVO) => {
  return await request.put<boolean>({ url: '/tms/customer-address/update', data })
}

/** 删除货主常用地址 */
export const deleteCustomerAddress = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/customer-address/delete', params: { id } })
}

/** 查询货主常用地址列表 */
export const getCustomerAddressList = async (customerId: number, addressType?: number) => {
  return await request.get<TmsCustomerAddressRespVO[]>({
    url: '/tms/customer-address/list',
    params: { customerId, addressType }
  })
}
