import request from '@/config/axios'

/** TMS 在途车次分页 Request VO */
export interface TmsTrackTripPageReqVO extends PageParam {
  keyword?: string // 派车单号或订单号
  vehicleNo?: string // 主车车牌快照
  customerId?: number // 货主编号
  operatorSource?: number // 最新节点操作来源，参见 TmsExceptionReportSourceEnum 枚举
  status?: number // 状态，参见 TmsTripStatusEnum 枚举
  delayed?: boolean // 是否仅看停滞超时
}

/** TMS 在途车次 Response VO */
export interface TmsTrackTripRespVO {
  id: number // 编号
  no: string // 派车单号
  status: number // 状态，参见 TmsTripStatusEnum 枚举
  carrierName?: string // 承运商名称
  vehicleNo: string // 主车车牌快照
  driverName: string // 司机姓名快照
  driverMobile?: string // 司机电话快照
  planDepartTime: Date // 计划发车时间
  departTime?: Date // 实际发车时间
  finishTime?: Date // 完成时间
  routeSummary?: string // 路线摘要
  orderCount: number // 配载订单数
  stopCount: number // 站点数
  finishedStopCount: number // 已完成站点数
  latestEventType?: number // 最新节点类型，参见 TmsTrackEventTypeEnum 枚举
  latestEventTime?: Date // 最新节点时间
  latestAddress?: string // 最新节点位置
  latestOperatorSource?: number // 最新节点操作来源，参见 TmsExceptionReportSourceEnum 枚举
  delayed: boolean // 是否停滞超时
}

/** TMS 在途节点 Response VO */
export interface TmsTrackEventRespVO {
  id: number // 编号
  tripId: number // 车次编号
  orderId?: number // 订单编号
  orderNo?: string // 订单号
  eventType: number // 节点类型，参见 TmsTrackEventTypeEnum 枚举
  eventTime: Date // 实际发生时间
  operatorSource: number // 操作来源，参见 TmsExceptionReportSourceEnum 枚举
  operatorName?: string // 操作人
  longitude?: number // 经度
  latitude?: number // 纬度
  address?: string // 位置描述
  fileUrls?: string[] // 现场照片
  remark?: string // 备注
  supplement: boolean // 是否补录
  createTime: Date // 创建时间
}

/** TMS 车次轨迹 Response VO */
export interface TmsTrackTrailRespVO {
  points: TmsTrackTrailPointRespVO[] // 轨迹点
}

/** TMS 在途节点新增/修改 Request VO */
export interface TmsTrackEventCreateReqVO {
  tripId: number // 车次编号
  orderId?: number // 订单编号
  eventType: number // 节点类型，参见 TmsTrackEventTypeEnum 枚举
  eventTime: Date | number // 实际发生时间
  address?: string // 位置描述
  fileUrls?: string[] // 现场照片
  remark?: string // 备注
}

/** TMS 签收登记 Request VO */
export interface TmsTrackEventSignReqVO {
  tripId: number // 车次编号
  orderId: number // 订单编号
  signTime: Date | number // 签收时间
  signerName: string // 签收人
  fileUrls?: string[] // 回单照片
  poundFileUrls?: string[] // 磅单照片
  loadWeight?: number // 装货净重
  receiveWeight?: number // 实收净重
  unloadedMeasure?: number // 实卸主计量，默认本车实装量
  remark?: string // 备注
}

/** TMS 轨迹点 Response VO */
export interface TmsTrackTrailPointRespVO {
  longitude: number // 经度
  latitude: number // 纬度
  time: Date // 时间
  address?: string // 位置描述
}

/** 查询在途车次分页 */
export const getTrackTripPage = async (params: TmsTrackTripPageReqVO) => {
  return await request.get<PageResult<TmsTrackTripRespVO>>({
    url: '/tms/track-event/trip-page',
    params
  })
}

/** 查询在途节点列表 */
export const getTrackEventList = async (tripId: number) => {
  return await request.get<TmsTrackEventRespVO[]>({
    url: '/tms/track-event/list',
    params: { tripId }
  })
}

/** 查询车次轨迹 */
export const getTrackTrail = async (tripId: number) => {
  return await request.get<TmsTrackTrailRespVO>({
    url: '/tms/track-event/trail',
    params: { tripId }
  })
}

/** 新增在途节点 */
export const createTrackEvent = async (data: TmsTrackEventCreateReqVO) => {
  return await request.post<number>({ url: '/tms/track-event/create', data })
}

/** 新增签收登记 */
export const signOrder = async (data: TmsTrackEventSignReqVO) => {
  return await request.post<number>({ url: '/tms/track-event/sign', data })
}
