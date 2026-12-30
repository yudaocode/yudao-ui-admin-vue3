import request from '@/config/axios'

/** TMS 货主端运费对账分页 Request VO */
export interface ShipperPortalStatementPageReqVO extends PageParam {
  statementNo?: string // 对账单号
  month?: string // 账期月份
  portalStatus?: number // 确认状态，参见 TmsCustomerConfirmStatusEnum 枚举
}

/** TMS 货主端运费对账分页 Response VO */
export interface ShipperPortalStatementPageRespVO {
  id: number // 对账单编号
  statementNo: string // 对账单号
  customerName: string // 货主名称
  periodStart: string // 账期开始
  periodEnd: string // 账期截止
  orderCount: number // 订单数
  freightTotal: number // 运费总额，单位：分
  paidTotal: number // 已付金额，单位：分
  portalStatus: number // 确认状态，参见 TmsCustomerConfirmStatusEnum 枚举
  confirmTime?: Date // 确认时间
}

/** TMS 货主端运费对账 Response VO */
export interface ShipperPortalStatementRespVO extends ShipperPortalStatementPageRespVO {
  adjustTotal: number // 优惠调差，单位：分
  disputeReason?: string // 异议说明
  disputeTime?: Date // 异议时间
}

/** TMS 货主端对账明细分页 Request VO */
export interface ShipperPortalStatementItemPageReqVO extends PageParam {
  statementId: number // 对账单编号
}

/** TMS 货主端对账明细 Response VO */
export interface ShipperPortalStatementItemRespVO {
  orderNo?: string // 订单号
  customerOrderNo?: string // 委托单号
  signTime?: Date // 签收时间
  originCity?: string // 始发城市
  destinationCity?: string // 目的城市
  billingWeight?: number // 计费重量，单位：吨
  billingVolume?: number // 计费体积，单位：方
  feeItemName: string // 费用项目
  freightAmount: number // 金额，单位：分
}

/** TMS 货主端确认对账单 Request VO */
export interface ShipperPortalStatementConfirmReqVO {
  id: number // 对账单编号
  netAmount: number // 页面所见净额，单位：分
}

/** TMS 货主端提出异议 Request VO */
export interface ShipperPortalStatementDisputeReqVO {
  id: number // 对账单编号
  netAmount: number // 页面所见净额，单位：分
  reason: string // 异议说明
}

/** 查询运费对账单分页 */
export const getStatementPage = async (params: ShipperPortalStatementPageReqVO) => {
  return await request.get<PageResult<ShipperPortalStatementPageRespVO>>({
    url: '/tms/portal/shipper/statement/page',
    params
  })
}

/** 查询运费对账单 */
export const getStatement = async (id: number) => {
  return await request.get<ShipperPortalStatementRespVO | null>({
    url: '/tms/portal/shipper/statement/get',
    params: { id }
  })
}

/** 查询运费对账单明细分页 */
export const getStatementItemPage = async (params: ShipperPortalStatementItemPageReqVO) => {
  return await request.get<PageResult<ShipperPortalStatementItemRespVO>>({
    url: '/tms/portal/shipper/statement/item-page',
    params
  })
}

/** 确认运费对账单 */
export const confirmStatement = async (data: ShipperPortalStatementConfirmReqVO) => {
  return await request.put<boolean>({ url: '/tms/portal/shipper/statement/confirm', data })
}

/** 对运费对账单提出异议 */
export const disputeStatement = async (data: ShipperPortalStatementDisputeReqVO) => {
  return await request.put<boolean>({ url: '/tms/portal/shipper/statement/dispute', data })
}

/** 导出运费对账单明细 Excel */
export const exportStatement = async (statementId: number) => {
  return await request.download<Blob>({
    url: '/tms/portal/shipper/statement/export-excel',
    params: { statementId }
  })
}
