import request from '@/config/axios'

/** TMS 货主端轨迹分页 Request VO */
export interface ShipperPortalTransitPageReqVO extends PageParam {
  keyword?: string // 订单号或委托单号
  statuses?: number[] // 订单状态数组，参见 TmsOrderStatusEnum 枚举
}

/** TMS 货主端轨迹分页 Response VO */
export interface ShipperPortalTransitPageRespVO {
  orderId: number // 订单编号
  orderNo: string // 订单号
  customerOrderNo?: string // 委托单号
  status: number // 订单状态，参见 TmsOrderStatusEnum 枚举
  originCity?: string // 始发城市
  destinationCity?: string // 目的城市
  latestNodeName?: string // 最新节点
  latestNodeTime?: Date // 最新节点时间
  podStatus: string // 回单状态：无、审核中、可下载
  hasException: boolean // 是否有异常
}

/** TMS 货主端轨迹时间轴 Response VO */
export interface ShipperPortalTimelineRespVO {
  batchIndex: number // 批次序号
  batchQuantity: number // 批次数量
  measureType: number // 主计量维度，参见 TmsMeasureTypeEnum 枚举
  nodes: ShipperPortalTimelineNodeRespVO[] // 节点
}

/** TMS 货主端电子回单 Response VO */
export interface ShipperPortalPodRespVO {
  podId?: string // 回单附件编号
  fileName: string // 文件名
  fileType?: string // 文件类型
  signerName?: string // 签收人
  signTime?: Date // 签收时间
  batchIndex: number // 批次序号
  downloadable: boolean // 是否可下载
  statusName: string // 状态说明
}

/** TMS 货主端异常进度 Response VO */
export interface ShipperPortalExceptionRespVO {
  exceptionNo: string // 异常单号
  exceptionType: number // 异常类型，参见 TmsExceptionTypeEnum 枚举
  occurTime: Date // 发生时间
  portalProgress: string // 处理进度：处理中、已处理
  closedTime?: Date // 处理完成时间
}

/** TMS 货主端轨迹节点 Response VO */
export interface ShipperPortalTimelineNodeRespVO {
  nodeType: number // 节点类型，参见 TmsTrackEventTypeEnum 枚举
  nodeName: string // 节点名称
  city?: string // 城市
  nodeTime?: Date // 节点时间
  finished: boolean // 是否已完成
}

/** 查询轨迹与回单分页 */
export const getTransitPage = async (params: ShipperPortalTransitPageReqVO) => {
  return await request.get<PageResult<ShipperPortalTransitPageRespVO>>({
    url: '/tms/portal/shipper/transit/page',
    params
  })
}

/** 查询订单的轨迹时间轴 */
export const getTimeline = async (orderId: number) => {
  return await request.get<ShipperPortalTimelineRespVO[]>({
    url: '/tms/portal/shipper/transit/timeline',
    params: { orderId }
  })
}

/** 查询订单的电子回单列表 */
export const getPodList = async (orderId: number) => {
  return await request.get<ShipperPortalPodRespVO[]>({
    url: '/tms/portal/shipper/transit/pod-list',
    params: { orderId }
  })
}

/** 查询订单的异常进度列表 */
export const getExceptionList = async (orderId: number) => {
  return await request.get<ShipperPortalExceptionRespVO[]>({
    url: '/tms/portal/shipper/transit/exception-list',
    params: { orderId }
  })
}

/** 下载电子回单 */
export const downloadPod = async (orderId: number, podId: string) => {
  return await request.download<Blob>({
    url: '/tms/portal/shipper/transit/pod-download',
    params: { orderId, podId }
  })
}
