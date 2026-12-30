import request from '@/config/axios'

/** TMS 回单分页 Request VO */
export interface TmsReceiptPageReqVO extends PageParam {
  orderNo?: string // 订单号
  tripNo?: string // 派车单号
  customerId?: number // 货主编号
  status?: number // 回单状态，参见 TmsReceiptStatusEnum 枚举
  lossOnly?: boolean // 是否仅看亏吨
  signTime?: string[] // 签收时间
}

/** TMS 回单 Response VO */
export interface TmsReceiptRespVO {
  id: number // 编号
  orderId: number // 订单编号
  orderNo: string // 订单号
  transportMode?: number // 业务模式，参见 TmsTransportModeEnum 枚举
  customerId?: number // 货主编号
  customerName?: string // 货主名称
  tripId: number // 车次编号
  tripNo: string // 派车单号
  vehicleNo?: string // 主车车牌
  driverName?: string // 司机姓名
  status: number // 回单状态，参见 TmsReceiptStatusEnum 枚举
  signTime: Date // 签收时间
  signerName?: string // 签收人
  fileUrls?: string[] // 回单照片
  poundFileUrls?: string[] // 磅单照片
  loadWeight?: number // 装货净重
  receiveWeight?: number // 实收净重
  diffWeight?: number // 磅差，实收减装货，单位：吨
  loadedMeasure?: number // 本车实装主计量
  unloadedMeasure?: number // 实卸主计量
  auditUserId?: number // 审核人
  auditUserName?: string // 审核人名称
  auditTime?: Date // 审核时间
  auditRemark?: string // 审核意见
  remark?: string // 备注
  billed?: boolean // 受控费用是否已入账
  createTime: Date // 创建时间
}

/** TMS 上传回单 Request VO */
export interface TmsReceiptUploadReqVO {
  id: number // 编号
  fileUrls: string[] // 回单照片
  poundFileUrls?: string[] // 磅单照片
  loadWeight?: number // 装货净重
  receiveWeight?: number // 实收净重
  remark?: string // 备注
}

/** TMS 核收回单 Request VO */
export interface TmsReceiptConfirmReqVO {
  id: number // 编号
  loadWeight?: number // 装货净重
  receiveWeight?: number // 实收净重
  auditRemark?: string // 审核意见
}

/** TMS 驳回回单 Request VO */
export interface TmsReceiptRejectReqVO {
  id: number // 编号
  auditRemark: string // 审核意见
}

/** TMS 反核收回单 Request VO */
export interface TmsReceiptCancelConfirmReqVO {
  id: number // 编号
  reason: string // 反核收原因
}

/** 查询回单分页 */
export const getReceiptPage = async (params: TmsReceiptPageReqVO) => {
  return await request.get<PageResult<TmsReceiptRespVO>>({ url: '/tms/receipt/page', params })
}

/** 查询回单 */
export const getReceipt = async (id: number) => {
  return await request.get<TmsReceiptRespVO | null>({ url: '/tms/receipt/get', params: { id } })
}

/** 上传回单 */
export const uploadReceipt = async (data: TmsReceiptUploadReqVO) => {
  return await request.put<boolean>({ url: '/tms/receipt/upload', data })
}

/** 核收回单 */
export const confirmReceipt = async (data: TmsReceiptConfirmReqVO) => {
  return await request.put<boolean>({ url: '/tms/receipt/confirm', data })
}

/** 驳回回单 */
export const rejectReceipt = async (data: TmsReceiptRejectReqVO) => {
  return await request.put<boolean>({ url: '/tms/receipt/reject', data })
}

/** 反核收回单 */
export const cancelConfirmReceipt = async (data: TmsReceiptCancelConfirmReqVO) => {
  return await request.put<boolean>({ url: '/tms/receipt/cancel-confirm', data })
}

/** 导出回单 Excel */
export const exportReceipt = async (params: TmsReceiptPageReqVO) => {
  return await request.download<Blob>({ url: '/tms/receipt/export-excel', params })
}
