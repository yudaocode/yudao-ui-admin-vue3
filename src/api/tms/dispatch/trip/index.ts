import type { TmsTripCreateReqVO } from '@/api/tms/dispatch/workbench'

import request from '@/config/axios'

/** TMS 编辑派车单配载 Request VO */
export interface TmsTripUpdateReqVO {
  id: number // 编号
  planDepartTime: Date // 计划发车时间
  remark?: string // 备注
  orders: TmsTripOrderUpdateReqVO[] // 配载订单
  stops?: TmsTripStopUpdateReqVO[] // 经停站，为空时自动生成
  confirmWarnings?: boolean // 是否已确认提醒
}

/** TMS 派车单改派 Request VO */
export interface TmsTripReassignReqVO {
  id: number // 编号
  carrierId?: number // 承运商编号
  vehicleId: number // 主车编号
  trailerId?: number // 挂车编号
  driverId: number // 司机编号
  reason: string // 改派原因
  confirmWarnings?: boolean // 是否已确认提醒
}

/** TMS 修正实装量 Request VO */
export interface TmsTripUpdateLoadedReqVO {
  id: number // 编号
  orders: TmsTripUpdateLoadedOrderReqVO[] // 实装量
  reason: string // 修正原因
}

/** TMS 作废派车单 Request VO */
export interface TmsTripCancelReqVO {
  id: number // 编号
  reason: string // 作废原因
}

/** TMS 派车单发车 Request VO */
export interface TmsTripDepartReqVO {
  id: number // 编号
  departTime?: Date // 发车时间，默认当前时间
  remark?: string // 备注
}

/** TMS 经停站到达 Request VO */
export interface TmsTripStopArriveReqVO {
  stopId: number // 经停站编号
  arriveTime?: Date // 到达时间，默认当前时间
  longitude?: number // 经度
  latitude?: number // 纬度
  confirmSkip?: boolean // 是否确认跳站
  remark?: string // 备注
}

/** TMS 经停站装卸完成 Request VO */
export interface TmsTripStopFinishReqVO {
  stopId: number // 经停站编号
  finishTime?: Date // 完成时间，默认当前时间
  orders?: TmsTripStopFinishOrderReqVO[] // 本站订单装卸量
  voucherUrls?: string[] // 装卸凭证
  remark?: string // 备注
}

/** TMS 派车单 Response VO */
export interface TmsTripRespVO {
  id: number // 编号
  no: string // 派车单号
  status: number // 状态，参见 TmsTripStatusEnum 枚举
  carrierId?: number // 承运商编号
  carrierName?: string // 承运商名称，自营为空
  vehicleId: number // 主车编号
  vehicleNo: string // 主车车牌快照
  trailerId?: number // 挂车编号
  trailerNo?: string // 挂车车牌快照
  driverId: number // 司机编号
  driverName: string // 司机姓名快照
  driverMobile?: string // 司机电话快照
  planDepartTime: Date // 计划发车时间
  departTime?: Date // 实际发车时间
  finishTime?: Date // 完成时间
  priceAgreementId?: number // 命中应付价格协议编号快照
  sharedCost?: number // 共享应付总额，单位：分；无成本权限时为空
  cancelTime?: Date // 作废时间
  cancelReason?: string // 作废原因
  remark?: string // 备注
  routeSummary?: string // 路线摘要
  orderCount: number // 配载订单数
  totalWeight?: number // 实装总重量，单位：吨
  stopCount: number // 站点数
  finishedStopCount: number // 已完成站点数
  stops?: TmsTripStopRespVO[] // 经停站
  orders?: TmsTripOrderRespVO[] // 配载订单
  createTime: Date // 创建时间
}

/** TMS 派车单分页 Request VO */
export interface TmsTripPageReqVO extends PageParam {
  no?: string // 派车单号
  orderNo?: string // 订单号
  vehicleNo?: string // 主车车牌快照
  driverId?: number // 司机编号
  carrierId?: number // 承运商编号
  selfOperated?: boolean // 是否仅查自营
  status?: number // 状态，参见 TmsTripStatusEnum 枚举
  planDepartTime?: string[] // 计划发车时间
}

/** TMS 派车单配载订单 Request VO */
export interface TmsTripOrderUpdateReqVO {
  orderId: number // 订单编号
  loadedMeasure: number // 本车实装主计量
  loadedWeight?: number // 实装重量
  loadedVolume?: number // 实装体积
  loadedCount?: number // 实装件数
  remark?: string // 备注
}

/** TMS 派车单经停站 Request VO */
export interface TmsTripStopUpdateReqVO {
  type: number // 站点类型，参见 TmsTripStopTypeEnum 枚举
  areaId: number // 地区编号
  address: string // 详细地址
  contactName?: string // 联系人
  contactMobile?: string // 联系电话
  planArriveTime?: Date // 计划到达时间
  orderIds: number[] // 关联订单编号
}

/** TMS 派车单配载订单 Request VO */
export interface TmsTripUpdateLoadedOrderReqVO {
  orderId: number // 订单编号
  loadedMeasure: number // 本车实装主计量
  loadedWeight?: number // 实装重量
  loadedVolume?: number // 实装体积
  loadedCount?: number // 实装件数
}

/** TMS 本站订单装卸量 Request VO */
export interface TmsTripStopFinishOrderReqVO {
  orderId: number // 订单编号
  measure: number // 实装或实卸主计量
  weight?: number // 实装重量，单位：吨
  volume?: number // 实装体积，单位：方
  count?: number // 实装件数
}

/** TMS 派车单经停站 Response VO */
export interface TmsTripStopRespVO {
  id: number // 编号
  sort: number // 站点顺序
  type: number // 站点类型，参见 TmsTripStopTypeEnum 枚举
  status: number // 状态，参见 TmsTripStopStatusEnum 枚举
  areaId: number // 地区编号
  areaName?: string // 地区名称
  address: string // 详细地址
  contactName?: string // 联系人
  contactMobile?: string // 联系电话
  planArriveTime?: Date // 计划到达时间
  arriveTime?: Date // 实际到达时间
  finishTime?: Date // 装卸完成时间
  voucherUrls?: string[] // 装卸凭证地址
  remark?: string // 备注
  orderIds: number[] // 关联订单编号
}

/** TMS 派车单配载订单 Response VO */
export interface TmsTripOrderRespVO {
  id: number // 编号
  orderId: number // 订单编号
  orderNo: string // 订单号
  customerName: string // 货主名称快照
  measureType: number // 主计量维度，参见 TmsMeasureTypeEnum 枚举
  remainingMeasure: number // 订单剩余可派量
  loadStopId: number // 装货站编号
  unloadStopId: number // 卸货站编号
  loadedMeasure: number // 本车实装主计量
  loadedWeight?: number // 实装重量
  loadedVolume?: number // 实装体积
  loadedCount?: number // 实装件数
  unloadedMeasure?: number // 实卸主计量
  allocatedCost?: number // 分摊成本，单位：分；无成本权限时为空
  receiptStatus?: number // 回单状态，参见 TmsReceiptStatusEnum 枚举
  remark?: string // 备注
}

/** TMS 派车单操作日志分页 Request VO */
export interface TmsTripOperateLogPageReqVO extends PageParam {
  tripId: number // 派车单编号
}

/** TMS 派车单操作日志 Response VO */
export interface TmsTripOperateLogRespVO {
  id: number // 日志编号
  userName: string // 操作人名称
  subType: string // 操作名
  action: string // 操作内容
  createTime: Date // 操作时间
}

/** 新增派车单 */
export const createTrip = async (data: TmsTripCreateReqVO) => {
  return await request.post<number>({ url: '/tms/trip/create', data })
}

/** 更新派车单的配载 */
export const updateTrip = async (data: TmsTripUpdateReqVO) => {
  return await request.put<boolean>({ url: '/tms/trip/update', data })
}

/** 改派派车单 */
export const reassignTrip = async (data: TmsTripReassignReqVO) => {
  return await request.put<boolean>({ url: '/tms/trip/reassign', data })
}

/** 修正派车单的实装量 */
export const updateTripLoaded = async (data: TmsTripUpdateLoadedReqVO) => {
  return await request.put<boolean>({ url: '/tms/trip/update-loaded', data })
}

/** 作废派车单 */
export const cancelTrip = async (data: TmsTripCancelReqVO) => {
  return await request.put<boolean>({ url: '/tms/trip/cancel', data })
}

/** 派车单发车 */
export const departTrip = async (data: TmsTripDepartReqVO) => {
  return await request.put<boolean>({ url: '/tms/trip/depart', data })
}

/** 经停站到达 */
export const arriveTripStop = async (data: TmsTripStopArriveReqVO) => {
  return await request.put<boolean>({ url: '/tms/trip/stop/arrive', data })
}

/** 经停站装卸完成 */
export const finishTripStop = async (data: TmsTripStopFinishReqVO) => {
  return await request.put<boolean>({ url: '/tms/trip/stop/finish', data })
}

/** 查询派车单 */
export const getTrip = async (id: number) => {
  return await request.get<TmsTripRespVO | null>({ url: '/tms/trip/get', params: { id } })
}

/** 查询派车单分页 */
export const getTripPage = async (params: TmsTripPageReqVO) => {
  return await request.get<PageResult<TmsTripRespVO>>({ url: '/tms/trip/page', params })
}

/** 查询派车单操作日志分页 */
export const getTripOperateLogPage = async (params: TmsTripOperateLogPageReqVO) => {
  return await request.get<PageResult<TmsTripOperateLogRespVO>>({
    url: '/tms/trip/operate-log-page',
    params
  })
}

/** 导出派车单 Excel */
export const exportTrip = async (params: TmsTripPageReqVO) => {
  return await request.download<Blob>({ url: '/tms/trip/export-excel', params })
}

/** 查询在途和异常登记所需的车次与配载信息 */
export const getTransitTrip = async (id: number) => {
  return await request.get<TmsTripRespVO | null>({ url: '/tms/trip/get-transit', params: { id } })
}

/** 查询异常上报可选派车单精简列表 */
export const getExceptionTripSimpleList = async (no?: string) => {
  return await request.get<TmsTripRespVO[]>({
    url: '/tms/trip/exception-simple-list',
    params: { no }
  })
}
