import type { TmsPriceCalculateRespVO } from '@/api/tms/order/price-agreement'

import request from '@/config/axios'

/** TMS 待派订单分页 Request VO */
export interface TmsDispatchOrderPageReqVO extends PageParam {
  orderNo?: string // 订单号或外部单号
  customerId?: number // 货主客户编号
  transportMode?: number // 业务模式，参见 TmsTransportModeEnum 枚举
  senderAreaId?: number // 发货省市区编号
  receiverAreaId?: number // 收货省市区编号
  requirePickupTime?: string[] // 要求提货时间
  status?: number // 执行状态，参见 TmsOrderStatusEnum 枚举
  ids?: number[] // 订单编号数组
}

/** TMS 待派订单 Response VO */
export interface TmsDispatchOrderRespVO {
  id: number // 编号
  no: string // 运输订单号
  transportMode: number // 业务模式，参见 TmsTransportModeEnum 枚举
  sourceNo?: string // 外部/客户委托单号
  customerId: number // 货主客户编号
  customerName: string // 货主名称快照
  goodsType?: number // 货物类型，字典 tms_goods_type
  requirePickupTime?: Date // 要求提货时间
  requireDeliveryTime?: Date // 要求送达时间
  requireVehicleType?: number // 要求车型，字典 tms_vehicle_type
  remark?: string // 内部备注
  senderName: string // 发货单位/人快照
  senderContact?: string // 发货联系人
  senderMobile?: string // 发货联系电话
  senderAreaId?: number // 发货省市区编号
  senderAreaName?: string // 发货省市区名称
  senderAddress: string // 发货详细地址
  receiverName: string // 收货单位/人快照
  receiverContact?: string // 收货联系人
  receiverMobile?: string // 收货联系电话
  receiverAreaId?: number // 收货省市区编号
  receiverAreaName?: string // 收货省市区名称
  receiverAddress: string // 收货详细地址
  measureType: number // 主计量维度，参见 TmsMeasureTypeEnum 枚举
  plannedCount: number // 原计划总件数快照
  plannedWeight: number // 原计划总重量快照
  plannedVolume: number // 原计划总体积快照
  plannedMeasure: number // 当前有效计划主计量
  dispatchedMeasure: number // 已派主计量
  remainingMeasure: number // 剩余可派量
  status: number // 执行状态，参见 TmsOrderStatusEnum 枚举
}

/** TMS 可派车辆列表 Request VO */
export interface TmsDispatchVehicleListReqVO {
  carrierId?: number // 承运商编号，自营为空
  type?: number // 车辆类别，参见 TmsVehicleCategoryEnum 枚举
  planDepartTime?: string // 计划发车时间
}

/** TMS 可派车辆 Response VO */
export interface TmsDispatchVehicleRespVO {
  id: number // 编号
  plateNo: string // 车牌号
  vehicleCategory: number // 类别，参见 TmsVehicleCategoryEnum 枚举
  ownershipType: number // 归属，参见 TmsOwnershipTypeEnum 枚举
  carrierId?: number // 承运商编号
  vehicleType: number // 车型，字典 tms_vehicle_type
  vehicleLength?: number // 车长
  loadWeight?: number // 核载吨位
  loadVolume?: number // 核载方数
  defaultTrailerId?: number // 默认挂车编号
  dispatchable: boolean // 是否可派
  reasons: string[] // 禁派或提醒原因
}

/** TMS 可派司机列表 Request VO */
export interface TmsDispatchDriverListReqVO {
  carrierId?: number // 承运商编号，自营为空
  planDepartTime?: string // 计划发车时间
}

/** TMS 可派司机 Response VO */
export interface TmsDispatchDriverRespVO {
  id: number // 编号
  name: string // 姓名
  mobile: string // 手机号
  ownershipType: number // 归属，参见 TmsOwnershipTypeEnum 枚举
  carrierId?: number // 承运商编号
  licenseType: string // 准驾车型，字典 tms_license_type
  defaultVehicleId?: number // 默认主车编号
  dispatchable: boolean // 是否可派
  reasons: string[] // 禁派或提醒原因
}

/** TMS 经停站预览 Response VO */
export interface TmsDispatchStopRespVO {
  sort: number // 站点顺序
  type: number // 站点类型，参见 TmsTripStopTypeEnum 枚举
  areaId: number // 地区编号
  areaName?: string // 地区名称
  address: string // 详细地址
  contactName?: string // 联系人
  contactMobile?: string // 联系电话
  planArriveTime?: Date // 计划到达时间
  orderIds: number[] // 关联订单编号
}

/** TMS 新建派车单 Request VO */
export interface TmsTripCreateReqVO {
  carrierId?: number // 承运商编号
  vehicleId: number // 主车编号
  trailerId?: number // 挂车编号
  driverId: number // 司机编号
  planDepartTime: Date // 计划发车时间
  remark?: string // 备注
  orders: TmsTripOrderCreateReqVO[] // 配载订单
  stops?: TmsTripStopCreateReqVO[] // 经停站，为空时自动生成
  payableAmount?: number // 干线应付，单位：分；为空则不生成
  priceAgreementId?: number // 命中应付协议编号
  confirmWarnings?: boolean // 是否已确认提醒
}

/** TMS 派车校验结果 Response VO */
export interface TmsDispatchCheckRespVO {
  errors: string[] // 禁派原因
  warnings: string[] // 需要确认的提醒
}

/** TMS 派车单配载订单 Request VO */
export interface TmsTripOrderCreateReqVO {
  orderId: number // 订单编号
  loadedMeasure: number // 本车实装主计量
  loadedWeight?: number // 实装重量
  loadedVolume?: number // 实装体积
  loadedCount?: number // 实装件数
  remark?: string // 备注
}

/** TMS 派车单经停站 Request VO */
export interface TmsTripStopCreateReqVO {
  type: number // 站点类型，参见 TmsTripStopTypeEnum 枚举
  areaId: number // 地区编号
  address: string // 详细地址
  contactName?: string // 联系人
  contactMobile?: string // 联系电话
  planArriveTime?: Date // 计划到达时间
  orderIds: number[] // 关联订单编号
}

/** 查询待派订单分页 */
export const getDispatchOrderPage = async (params: TmsDispatchOrderPageReqVO) => {
  return await request.get<PageResult<TmsDispatchOrderRespVO>>({
    url: '/tms/dispatch-workbench/order-page',
    params
  })
}

/** 查询可派车辆列表 */
export const getDispatchVehicleList = async (params: TmsDispatchVehicleListReqVO) => {
  return await request.get<TmsDispatchVehicleRespVO[]>({
    url: '/tms/dispatch-workbench/vehicle-list',
    params
  })
}

/** 查询可派司机列表 */
export const getDispatchDriverList = async (params: TmsDispatchDriverListReqVO) => {
  return await request.get<TmsDispatchDriverRespVO[]>({
    url: '/tms/dispatch-workbench/driver-list',
    params
  })
}

/** 查询按订单生成的经停站 */
export const generateStops = async (data: number[]) => {
  return await request.post<TmsDispatchStopRespVO[]>({
    url: '/tms/dispatch-workbench/generate-stops',
    data
  })
}

/** 校验派车信息 */
export const checkTrip = async (data: TmsTripCreateReqVO) => {
  return await request.post<TmsDispatchCheckRespVO>({ url: '/tms/dispatch-workbench/check', data })
}

/** 按派车方案试算干线应付 */
export const calculateTripPrice = async (data: TmsTripCreateReqVO) => {
  return await request.post<TmsPriceCalculateRespVO>({
    url: '/tms/dispatch-workbench/calculate-price',
    data
  })
}
