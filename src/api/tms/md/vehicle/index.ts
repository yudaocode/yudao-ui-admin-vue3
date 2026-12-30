import request from '@/config/axios'

/** TMS 车辆新增/修改 Request VO */
export interface TmsVehicleSaveReqVO {
  id?: number // 编号
  plateNo: string // 车牌号
  plateColor: number // 颜色，字典 tms_plate_color
  vehicleCategory: number // 类别，参见 TmsVehicleCategoryEnum 枚举
  ownershipType: number // 归属，参见 TmsOwnershipTypeEnum 枚举
  carrierId?: number // 承运商编号
  vehicleType: number // 车型，字典 tms_vehicle_type
  vehicleLength?: number // 车长
  loadWeight?: number // 核载吨位
  loadVolume?: number // 核载方数
  grossWeight?: number // 总质量
  tractionWeight?: number // 准牵引总质量
  defaultTrailerId?: number // 默认挂车编号
  vin?: string // 车辆识别代号
  remark?: string // 备注
}

/** TMS 车辆修改状态 Request VO */
export interface TmsVehicleUpdateStatusReqVO {
  id: number // 编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** TMS 车辆 Response VO */
export interface TmsVehicleRespVO {
  id: number // 编号
  plateNo: string // 车牌号
  plateColor: number // 颜色，字典 tms_plate_color
  vehicleCategory: number // 类别，参见 TmsVehicleCategoryEnum 枚举
  ownershipType: number // 归属，参见 TmsOwnershipTypeEnum 枚举
  carrierId?: number // 承运商编号
  carrierName?: string // 承运商名称
  vehicleType: number // 车型，字典 tms_vehicle_type
  vehicleLength?: number // 车长
  loadWeight?: number // 核载吨位
  loadVolume?: number // 核载方数
  grossWeight?: number // 总质量
  tractionWeight?: number // 准牵引总质量
  defaultTrailerId?: number // 默认挂车编号
  defaultTrailerPlateNo?: string // 默认挂车车牌
  vin?: string // 车辆识别代号
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  certState?: number // 证照状态，参见 TmsCertStateEnum 枚举
  certRemainDays?: number // 证照剩余天数，过期为负数
  dispatchable?: boolean // 是否可派
  reasons?: string[] // 禁派或提醒原因
  createTime: Date // 创建时间
}

/** TMS 车辆分页 Request VO */
export interface TmsVehiclePageReqVO extends PageParam {
  plateNo?: string // 车牌号
  vehicleCategory?: number // 类别，参见 TmsVehicleCategoryEnum 枚举
  ownershipType?: number // 归属，参见 TmsOwnershipTypeEnum 枚举
  carrierId?: number // 承运商编号
  vehicleType?: number // 车型，字典 tms_vehicle_type
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 新增车辆 */
export const createVehicle = async (data: TmsVehicleSaveReqVO) => {
  return await request.post<number>({ url: '/tms/vehicle/create', data })
}

/** 更新车辆 */
export const updateVehicle = async (data: TmsVehicleSaveReqVO) => {
  return await request.put<boolean>({ url: '/tms/vehicle/update', data })
}

/** 更新车辆状态 */
export const updateVehicleStatus = async (data: TmsVehicleUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/tms/vehicle/update-status', data })
}

/** 删除车辆 */
export const deleteVehicle = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/vehicle/delete', params: { id } })
}

/** 查询车辆 */
export const getVehicle = async (id: number) => {
  return await request.get<TmsVehicleRespVO | null>({ url: '/tms/vehicle/get', params: { id } })
}

/** 查询车辆分页 */
export const getVehiclePage = async (params: TmsVehiclePageReqVO) => {
  return await request.get<PageResult<TmsVehicleRespVO>>({ url: '/tms/vehicle/page', params })
}

/** 查询车辆精简列表 */
export const getSimpleVehicleList = async (
  vehicleCategory?: number,
  ownershipType?: number,
  carrierId?: number,
  status?: number
) => {
  return await request.get<TmsVehicleRespVO[]>({
    url: '/tms/vehicle/simple-list',
    params: { status, vehicleCategory, ownershipType, carrierId }
  })
}

/** 导出车辆 Excel */
export const exportVehicle = async (params: TmsVehiclePageReqVO) => {
  return await request.download<Blob>({ url: '/tms/vehicle/export-excel', params })
}
