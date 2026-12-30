import request from '@/config/axios'

/** TMS 费用流水新增/修改 Request VO */
export interface TmsFeeCreateReqVO {
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  orderId?: number // 订单编号
  tripId?: number // 车次编号
  partyType?: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId?: number // 往来方编号
  feeType: number // 费用类型，参见 TmsFeeTypeEnum 枚举
  amount: number // 金额，单位：分，扣款为负数
  priceAgreementId?: number // 采用的干线应付协议编号
  occurTime: Date | number // 发生时间
  voucherUrls?: string[] // 凭证地址
  remark: string // 备注
}

/** TMS 费用流水新增/修改 Request VO */
export interface TmsFeeUpdateReqVO {
  id: number // 编号
  feeType: number // 费用类型，参见 TmsFeeTypeEnum 枚举
  amount: number // 金额，单位：分，扣款为负数
  occurTime: Date | number // 发生时间
  voucherUrls?: string[] // 凭证地址
  remark: string // 备注
}

/** TMS 费用流水 Response VO */
export interface TmsFeeRespVO {
  id: number // 编号
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  orderId?: number // 订单编号
  orderNo?: string // 订单号
  tripId?: number // 车次编号
  tripNo?: string // 派车单号
  partyType?: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId?: number // 往来方编号
  partyName?: string // 往来方名称快照
  feeType: number // 费用类型，参见 TmsFeeTypeEnum 枚举
  sourceType: number // 来源，参见 TmsFeeSourceTypeEnum 枚举
  sourceId?: number // 来源单编号
  amount: number // 金额，单位：分
  needReceiptStatus: boolean // 是否受电子回单核收闸门限制
  unitPrice?: number // 生成时快照单价，单位：分
  occurTime: Date // 发生时间
  statementId?: number // 对账单编号
  statementNo?: string // 对账单号
  voucherUrls?: string[] // 凭证地址
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** TMS 费用流水分页 Request VO */
export interface TmsFeePageReqVO extends PageParam {
  direction?: number // 方向，参见 TmsFeeDirectionEnum 枚举
  orderNo?: string // 订单号
  tripNo?: string // 派车单号
  partyType?: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId?: number // 往来方编号
  feeType?: number // 费用类型，参见 TmsFeeTypeEnum 枚举
  sourceType?: number // 来源，参见 TmsFeeSourceTypeEnum 枚举
  billed?: boolean // 是否已入账
  occurTime?: string[] // 发生时间
}

/** TMS 费用汇总 Response VO */
export interface TmsFeeSummaryRespVO {
  count: number // 笔数
  positiveAmount: number // 正向合计，单位：分
  deductAmount: number // 扣款合计，单位：分
  netAmount: number // 净额，单位：分
}

/** TMS 毛利分析分页 Request VO */
export interface TmsProfitPageReqVO extends PageParam {
  dimension: string // 统计维度：order、trip、customer
  keyword?: string // 单号或货主名称
  createTime?: string[] // 创建时间
}

/** TMS 毛利分析 Response VO */
export interface TmsProfitRespVO {
  id: number // 订单、派车单或货主编号
  no: string // 单号或货主名称
  name?: string // 货主、车牌等补充信息
  transportMode?: number // 业务模式，参见 TmsTransportModeEnum 枚举
  receivableAmount: number // 应收，单位：分
  directCost: number // 直属应付，单位：分
  allocatedCost: number // 分摊成本，单位：分
  profit: number // 毛利，单位：分
  profitRate?: number // 毛利率，单位：%，应收为0时为空
  costed?: boolean // 成本是否已归集
}

/** TMS 毛利汇总 Response VO */
export interface TmsProfitSummaryRespVO {
  orderCount: number // 有效订单数
  costedOrderCount: number // 成本已归集订单数
  receivableAmount: number // 总应收，单位：分
  payableAmount: number // 总应付（含分摊），单位：分
  profit: number // 综合毛利，单位：分
}

/** 新增费用 */
export const createFee = async (data: TmsFeeCreateReqVO) => {
  return await request.post<number>({ url: '/tms/fee/create', data })
}

/** 更新费用 */
export const updateFee = async (data: TmsFeeUpdateReqVO) => {
  return await request.put<boolean>({ url: '/tms/fee/update', data })
}

/** 删除费用 */
export const deleteFee = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/fee/delete', params: { id } })
}

/** 查询费用 */
export const getFee = async (id: number) => {
  return await request.get<TmsFeeRespVO | null>({ url: '/tms/fee/get', params: { id } })
}

/** 查询费用分页 */
export const getFeePage = async (params: TmsFeePageReqVO) => {
  return await request.get<PageResult<TmsFeeRespVO>>({ url: '/tms/fee/page', params })
}

/** 查询费用汇总 */
export const getFeeSummary = async (params: TmsFeePageReqVO) => {
  return await request.get<TmsFeeSummaryRespVO>({ url: '/tms/fee/get-summary', params })
}

/** 查询毛利分页 */
export const getProfitPage = async (params: TmsProfitPageReqVO) => {
  return await request.get<PageResult<TmsProfitRespVO>>({ url: '/tms/fee/profit-page', params })
}

/** 查询毛利汇总 */
export const getProfitSummary = async (createTime?: string[]) => {
  return await request.get<TmsProfitSummaryRespVO>({
    url: '/tms/fee/profit-summary',
    params: { createTime }
  })
}

/** 导出费用 Excel */
export const exportFee = async (params: TmsFeePageReqVO) => {
  return await request.download<Blob>({ url: '/tms/fee/export-excel', params })
}
