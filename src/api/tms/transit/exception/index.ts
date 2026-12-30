import request from '@/config/axios'

/** TMS 异常理赔新增/修改 Request VO */
export interface TmsExceptionCreateReqVO {
  orderId?: number // 订单编号
  tripId?: number // 车次编号
  type: number // 异常类型，参见 TmsExceptionTypeEnum 枚举
  occurTime: Date | number // 发生时间
  description: string // 异常描述
  fileUrls?: string[] // 现场照片
}

/** TMS 异常定责 Request VO */
export interface TmsExceptionAdjudicateReqVO {
  id: number // 编号
  orderId?: number // 订单编号
  liableType: number // 责任方类型，参见 TmsExceptionLiableTypeEnum 枚举
  receivableAmount?: number // 应收影响，单位：分；加收为正、赔付为负
  payableAmount?: number // 应付影响，单位：分；扣款为负
  orderUnlocatable?: boolean // 是否确认无法定位到订单
  auditRemark: string // 审核意见
}

/** TMS 异常关闭 Request VO */
export interface TmsExceptionCloseReqVO {
  id: number // 编号
  auditRemark: string // 审核意见
}

/** TMS 撤销定责 Request VO */
export interface TmsExceptionRevokeReqVO {
  id: number // 编号
  reason: string // 撤销原因
}

/** TMS 异常理赔 Response VO */
export interface TmsExceptionRespVO {
  id: number // 编号
  no: string // 异常单号
  orderId?: number // 订单编号
  orderNo?: string // 订单号
  tripId?: number // 车次编号
  tripNo?: string // 派车单号
  type: number // 异常类型，参见 TmsExceptionTypeEnum 枚举
  occurTime: Date // 发生时间
  description: string // 异常描述
  fileUrls?: string[] // 现场照片
  reportSource: number // 上报来源，参见 TmsExceptionReportSourceEnum 枚举
  status: number // 状态，参见 TmsExceptionStatusEnum 枚举
  liableType?: number // 责任方类型，参见 TmsExceptionLiableTypeEnum 枚举
  liableId?: number // 责任方编号
  liableName?: string // 责任方名称
  auditUserId?: number // 审核人
  auditUserName?: string // 审核人名称
  auditTime?: Date // 审核时间
  auditRemark?: string // 审核意见
  reporterName?: string // 上报人名称
  receivableAmount?: number // 应收影响，单位：分；无费用权限时为空
  payableAmount?: number // 应付影响，单位：分；无费用权限时为空
  billed: boolean // 关联费用是否已入账
  fees?: TmsExceptionFeeRespVO[] // 关联费用；无费用权限时为空
  orders?: TmsExceptionOrderItemRespVO[] // 车次订单，用于定责时选择归属
  createTime: Date // 创建时间
}

/** TMS 异常理赔分页 Request VO */
export interface TmsExceptionPageReqVO extends PageParam {
  no?: string // 异常单号
  orderNo?: string // 订单号
  tripNo?: string // 派车单号
  type?: number // 异常类型，参见 TmsExceptionTypeEnum 枚举
  status?: number // 状态，参见 TmsExceptionStatusEnum 枚举
  liableType?: number // 责任方类型，参见 TmsExceptionLiableTypeEnum 枚举
  reportSource?: number // 上报来源，参见 TmsExceptionReportSourceEnum 枚举
  occurTime?: string[] // 发生时间
}

/** TMS 异常关联费用 Response VO */
export interface TmsExceptionFeeRespVO {
  id: number // 编号
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType?: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyName?: string // 往来方名称快照
  orderId?: number // 订单编号
  tripId?: number // 车次编号
  feeType: number // 费用类型，参见 TmsFeeTypeEnum 枚举
  amount: number // 金额，单位：分
  statementId?: number // 对账单编号
  statementNo?: string // 对账单号
}

/** TMS 车次订单 Response VO */
export interface TmsExceptionOrderItemRespVO {
  id: number // 订单编号
  no: string // 订单号
  customerName: string // 货主名称
}

/** 新增异常 */
export const createException = async (data: TmsExceptionCreateReqVO) => {
  return await request.post<number>({ url: '/tms/exception/create', data })
}

/** 异常定责 */
export const adjudicateException = async (data: TmsExceptionAdjudicateReqVO) => {
  return await request.put<boolean>({ url: '/tms/exception/adjudicate', data })
}

/** 关闭异常 */
export const closeException = async (data: TmsExceptionCloseReqVO) => {
  return await request.put<boolean>({ url: '/tms/exception/close', data })
}

/** 撤销异常定责 */
export const revokeException = async (data: TmsExceptionRevokeReqVO) => {
  return await request.put<boolean>({ url: '/tms/exception/revoke', data })
}

/** 查询异常 */
export const getException = async (id: number) => {
  return await request.get<TmsExceptionRespVO | null>({ url: '/tms/exception/get', params: { id } })
}

/** 查询异常分页 */
export const getExceptionPage = async (params: TmsExceptionPageReqVO) => {
  return await request.get<PageResult<TmsExceptionRespVO>>({ url: '/tms/exception/page', params })
}
