import type { DriverPortalStopRespVO } from '@/api/tms/portal/driver/task'

import request from '@/config/axios'

/** TMS 司机端可上报任务 Response VO */
export interface DriverPortalExceptionTripRespVO {
  tripId: number // 任务编号
  tripNo: string // 派车单号
  vehiclePlate: string // 车牌
  stops: DriverPortalStopRespVO[] // 站点
}

/** TMS 司机端上报异常 Request VO */
export interface DriverPortalExceptionCreateReqVO {
  tripId: number // 任务编号
  orderId?: number // 订单编号
  type: number // 异常类型，参见 TmsExceptionTypeEnum 枚举
  description: string // 描述
  fileUrls: string[] // 现场照片地址，至少 1 张
}

/** TMS 司机端异常分页 Request VO */
export interface DriverPortalExceptionPageReqVO extends PageParam {
  progress?: number // 进度：0 处理中、1 已处理
}

/** TMS 司机端异常分页 Response VO */
export interface DriverPortalExceptionPageRespVO {
  id: number // 异常编号
  exceptionNo: string // 异常单号
  exceptionType: number // 异常类型，参见 TmsExceptionTypeEnum 枚举
  tripNo: string // 派车单号
  occurTime: Date // 发生时间
  portalProgress: string // 处理进度：处理中、已处理
}

/** TMS 司机端异常 Response VO */
export interface DriverPortalExceptionRespVO extends DriverPortalExceptionPageRespVO {
  orderNo?: string // 订单号
  description: string // 描述
  photoIds: number[] // 照片编号
}

/** 查询可上报异常的任务列表 */
export const getDriverExceptionTripList = async () => {
  return await request.get<DriverPortalExceptionTripRespVO[]>({
    url: '/tms/portal/driver/exception/trip-simple-list'
  })
}

/** 上报异常 */
export const createDriverException = async (data: DriverPortalExceptionCreateReqVO) => {
  return await request.post<number>({
    url: '/tms/portal/driver/exception/create',
    data
  })
}

/** 查询上报记录分页 */
export const getDriverExceptionPage = async (params: DriverPortalExceptionPageReqVO) => {
  return await request.get<PageResult<DriverPortalExceptionPageRespVO>>({
    url: '/tms/portal/driver/exception/page',
    params
  })
}

/** 查询上报记录 */
export const getDriverException = async (id: number) => {
  return await request.get<DriverPortalExceptionRespVO | null>({
    url: '/tms/portal/driver/exception/get',
    params: { id }
  })
}

/** 查询现场照片，照片接口需要登录，不能直接作为图片地址 */
export const getDriverExceptionPhoto = async (id: number, photoId: number) => {
  return await request.download<Blob>({
    url: '/tms/portal/driver/exception/photo',
    params: { id, photoId }
  })
}
