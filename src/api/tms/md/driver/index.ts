import request from '@/config/axios'

/** TMS 司机新增/修改 Request VO */
export interface TmsDriverSaveReqVO {
  id?: number // 编号
  name: string // 姓名
  mobile: string // 手机号
  idCardNo?: string // 身份证号
  ownershipType: number // 归属，参见 TmsOwnershipTypeEnum 枚举
  carrierId?: number // 承运商编号
  licenseType: string // 准驾车型，字典 tms_license_type
  defaultVehicleId?: number // 默认主车编号
  remark?: string // 备注
}

/** TMS 司机修改状态 Request VO */
export interface TmsDriverUpdateStatusReqVO {
  id: number // 编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** TMS 司机 Response VO */
export interface TmsDriverRespVO {
  id: number // 编号
  name: string // 姓名
  mobile: string // 手机号
  idCardNo?: string // 身份证号
  ownershipType: number // 归属，参见 TmsOwnershipTypeEnum 枚举
  carrierId?: number // 承运商编号
  carrierName?: string // 承运商名称
  licenseType: string // 准驾车型，字典 tms_license_type
  defaultVehicleId?: number // 默认主车编号
  defaultVehiclePlateNo?: string // 默认主车车牌
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  certState?: number // 证照状态，参见 TmsCertStateEnum 枚举
  certRemainDays?: number // 证照剩余天数，过期为负数
  partyUserId?: number // 账号绑定编号
  accountState?: number // 账号状态：0未开通、1已开通、2已停用
  accountUserName?: string // 绑定账号昵称
  mobileMismatch?: boolean // 手机号与绑定账号是否不一致
  dispatchable?: boolean // 是否可派
  reasons?: string[] // 禁派或提醒原因
  createTime: Date // 创建时间
}

/** TMS 司机分页 Request VO */
export interface TmsDriverPageReqVO extends PageParam {
  name?: string // 姓名
  mobile?: string // 手机号
  ownershipType?: number // 归属，参见 TmsOwnershipTypeEnum 枚举
  carrierId?: number // 承运商编号
  licenseType?: string // 准驾车型，字典 tms_license_type
  accountState?: number // 账号状态：0未开通、1已开通、2已停用
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 新增司机 */
export const createDriver = async (data: TmsDriverSaveReqVO) => {
  return await request.post<number>({ url: '/tms/driver/create', data })
}

/** 更新司机 */
export const updateDriver = async (data: TmsDriverSaveReqVO) => {
  return await request.put<boolean>({ url: '/tms/driver/update', data })
}

/** 更新司机状态 */
export const updateDriverStatus = async (data: TmsDriverUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/tms/driver/update-status', data })
}

/** 删除司机 */
export const deleteDriver = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/driver/delete', params: { id } })
}

/** 查询司机 */
export const getDriver = async (id: number) => {
  return await request.get<TmsDriverRespVO | null>({ url: '/tms/driver/get', params: { id } })
}

/** 查询司机分页 */
export const getDriverPage = async (params: TmsDriverPageReqVO) => {
  return await request.get<PageResult<TmsDriverRespVO>>({ url: '/tms/driver/page', params })
}

/** 查询司机精简列表 */
export const getSimpleDriverList = async (ownershipType?: number, carrierId?: number) => {
  return await request.get<TmsDriverRespVO[]>({
    url: '/tms/driver/simple-list',
    params: { ownershipType, carrierId }
  })
}

/** 导出司机 Excel */
export const exportDriver = async (params: TmsDriverPageReqVO) => {
  return await request.download<Blob>({ url: '/tms/driver/export-excel', params })
}
