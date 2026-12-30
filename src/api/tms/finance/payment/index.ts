import request from '@/config/axios'

/** TMS 收付款单分页 Request VO */
export interface TmsPaymentPageReqVO extends PageParam {
  direction?: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType?: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId?: number // 往来方编号
  no?: string // 收付款单号
  bankFlowNo?: string // 银行流水号
  statementNo?: string // 对账单号
  status?: number // 状态，参见 TmsPaymentStatusEnum 枚举
  paymentTime?: string[] // 收付时间
}

/** TMS 收付款单 Response VO */
export interface TmsPaymentRespVO {
  id: number // 编号
  no: string // 收付款单号
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId: number // 往来方编号
  partyName: string // 往来方名称快照
  amount: number // 金额，单位：分
  paymentMethod: number // 收付方式，字典 tms_payment_method
  bankFlowNo?: string // 银行流水号
  paymentTime: Date // 收付时间
  voucherUrls?: string[] // 水单凭证地址
  status: number // 状态，参见 TmsPaymentStatusEnum 枚举
  voidUserId?: number // 作废人
  voidUserName?: string // 作废人名称
  voidTime?: Date // 作废时间
  voidReason?: string // 作废原因
  remark?: string // 备注
  creatorName?: string // 录入人名称
  items?: TmsPaymentItemRespVO[] // 核销明细
  createTime: Date // 创建时间
}

/** TMS 待核销对账单列表 Request VO */
export interface TmsPaymentCandidateReqVO {
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId: number // 往来方编号
}

/** TMS 待核销对账单 Response VO */
export interface TmsPaymentCandidateRespVO {
  id: number // 编号
  no: string // 对账单号
  periodStart: string // 账期开始
  periodEnd: string // 账期截止
  dueDate?: string // 到期日
  netAmount: number // 净额，单位：分
  paidAmount: number // 已核销金额，单位：分
  unpaidAmount: number // 未核销金额，单位：分
}

/** TMS 收付款单新增/修改 Request VO */
export interface TmsPaymentCreateReqVO {
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId: number // 往来方编号
  amount: number // 金额，单位：分
  paymentMethod: number // 收付方式，字典 tms_payment_method
  bankFlowNo?: string // 银行流水号
  paymentTime: Date | number // 收付时间
  voucherUrls?: string[] // 水单凭证地址
  remark?: string // 备注
  items: TmsPaymentItemCreateReqVO[] // 核销明细
}

/** TMS 作废收付款单 Request VO */
export interface TmsPaymentVoidReqVO {
  id: number // 编号
  voidReason: string // 作废原因
}

/** TMS 核销明细 Response VO */
export interface TmsPaymentItemRespVO {
  id: number // 编号
  statementId: number // 对账单编号
  statementNo: string // 对账单号
  periodStart?: string // 账期开始
  periodEnd?: string // 账期截止
  netAmount: number // 净额，单位：分
  paidAmount: number // 已核销金额，单位：分
  settlementStatus: number // 结算状态，参见 TmsSettlementStatusEnum 枚举
  amount: number // 核销金额，单位：分
}

/** TMS 核销明细 Request VO */
export interface TmsPaymentItemCreateReqVO {
  statementId: number // 对账单编号
  amount: number // 核销金额，单位：分
}

/** 查询收付款单分页 */
export const getPaymentPage = async (params: TmsPaymentPageReqVO) => {
  return await request.get<PageResult<TmsPaymentRespVO>>({ url: '/tms/payment/page', params })
}

/** 查询收付款单 */
export const getPayment = async (id: number) => {
  return await request.get<TmsPaymentRespVO | null>({ url: '/tms/payment/get', params: { id } })
}

/** 查询待核销的对账单列表 */
export const getCandidateStatementList = async (params: TmsPaymentCandidateReqVO) => {
  return await request.get<TmsPaymentCandidateRespVO[]>({
    url: '/tms/payment/candidate-statement-list',
    params
  })
}

/** 新增收付款单 */
export const createPayment = async (data: TmsPaymentCreateReqVO) => {
  return await request.post<number>({ url: '/tms/payment/create', data })
}

/** 作废收付款单 */
export const voidPayment = async (data: TmsPaymentVoidReqVO) => {
  return await request.put<boolean>({ url: '/tms/payment/void', data })
}

/** 导出收付款单 Excel */
export const exportPayment = async (params: TmsPaymentPageReqVO) => {
  return await request.download<Blob>({ url: '/tms/payment/export-excel', params })
}
