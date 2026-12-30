import request from '@/config/axios'

/** TMS 司机端任务分页 Request VO */
export interface DriverPortalTaskPageReqVO extends PageParam {
  tab?: number // 页签：1 待发车、2 运输中、3 已完成
}

/** TMS 司机端任务分页 Response VO */
export interface DriverPortalTaskPageRespVO {
  tripId: number // 任务编号
  tripNo: string // 派车单号
  vehiclePlate: string // 车牌
  originCity?: string // 始发城市
  destinationCity?: string // 目的城市
  planDepartTime: Date // 计划发车时间
  stopCount: number // 站点数
  finishedStopCount: number // 已完成站点数
  portalStatus: number // 任务状态，参见 TmsTripStatusEnum 枚举
}

/** TMS 司机端任务 Response VO */
export interface DriverPortalTaskRespVO extends DriverPortalTaskPageRespVO {
  departTime?: Date // 发车时间
  stops: DriverPortalStopRespVO[] // 站点
  nextAction: string // 下一步动作：DEPART、ARRIVE、COMPLETE、NONE
  nextStopId?: number // 下一步站点编号
}

/** TMS 司机端发车 Request VO */
export interface DriverPortalTaskDepartReqVO {
  tripId: number // 任务编号
}

/** TMS 司机端到站 Request VO */
export interface DriverPortalStopArriveReqVO {
  tripId: number // 任务编号
  stopId: number // 站点编号
  longitude?: number // 经度
  latitude?: number // 纬度
}

/** TMS 司机端完成本站 Request VO */
export interface DriverPortalStopCompleteReqVO {
  tripId: number // 任务编号
  stopId: number // 站点编号
  cargos?: DriverPortalStopCompleteCargoReqVO[] // 本站货物装卸数量
}

/** TMS 司机端提交回单 Request VO */
export interface DriverPortalPodSubmitReqVO {
  tripId: number // 任务编号
  stopId: number // 站点编号
  orderId: number // 订单编号
  fileUrls: string[] // 签收回单照片地址
  signerName?: string // 签收人
  poundFileUrls?: string[] // 磅单照片地址，大宗必填
  loadWeight?: number // 装货净重，单位：吨，大宗必填
  receiveWeight?: number // 实收净重，单位：吨，大宗必填
}

/** TMS 司机端站点 Response VO */
export interface DriverPortalStopRespVO {
  stopId: number // 站点编号
  sort: number // 站点顺序
  stopType: number // 站点类型，参见 TmsTripStopTypeEnum 枚举
  status: number // 站点状态，参见 TmsTripStopStatusEnum 枚举
  address: string // 地址
  contactName?: string // 联系人
  contactPhone?: string // 联系电话
  arriveTime?: Date // 到达时间
  finishTime?: Date // 完成时间
  cargos: DriverPortalCargoRespVO[] // 货物
}

/** TMS 本站货物装卸数量 Request VO */
export interface DriverPortalStopCompleteCargoReqVO {
  orderId: number // 订单编号
  quantity: number // 实装或实卸主计量
}

/** TMS 司机端货物 Response VO */
export interface DriverPortalCargoRespVO {
  orderId: number // 订单编号
  orderNo: string // 订单号
  goodsName?: string // 货物名称
  measureType: number // 主计量维度，参见 TmsMeasureTypeEnum 枚举
  quantity: number // 主计量数量
  count?: number // 装载件数
  bulk: boolean // 是否大宗，需要磅单
  goodsType?: number // 货物类型，字典 tms_goods_type
  collectOnDelivery: boolean // 是否到付单，到付单请联系调度
  podStatus?: number // 回单状态，参见 TmsReceiptStatusEnum 枚举
  podUploaded?: boolean // 是否已传回单照片
  weighbillUploaded?: boolean // 是否已传磅单照片
  podRemark?: string // 回单驳回原因
}

/** 查询出车任务分页 */
export const getDriverTaskPage = async (params: DriverPortalTaskPageReqVO) => {
  return await request.get<PageResult<DriverPortalTaskPageRespVO>>({
    url: '/tms/portal/driver/task/page',
    params
  })
}

/** 查询出车任务 */
export const getDriverTask = async (id: number) => {
  return await request.get<DriverPortalTaskRespVO | null>({
    url: '/tms/portal/driver/task/get',
    params: { id }
  })
}

/** 发车 */
export const departDriverTask = async (data: DriverPortalTaskDepartReqVO) => {
  return await request.put<boolean>({
    url: '/tms/portal/driver/task/depart',
    data
  })
}

/** 到达站点 */
export const arriveDriverStop = async (data: DriverPortalStopArriveReqVO) => {
  return await request.put<boolean>({
    url: '/tms/portal/driver/task/stop-arrive',
    data
  })
}

/** 完成本站装卸 */
export const completeDriverStop = async (data: DriverPortalStopCompleteReqVO) => {
  return await request.put<boolean>({
    url: '/tms/portal/driver/task/stop-complete',
    data
  })
}

/** 提交签收回单 */
export const submitDriverPod = async (data: DriverPortalPodSubmitReqVO) => {
  return await request.post<boolean>({
    url: '/tms/portal/driver/task/pod-submit',
    data
  })
}
