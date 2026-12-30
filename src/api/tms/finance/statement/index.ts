import request from '@/config/axios'

/** TMS 对账单分页 Request VO */
export interface TmsStatementPageReqVO extends PageParam {
  direction?: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType?: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId?: number // 往来方编号
  no?: string // 对账单号
  status?: number // 账单状态，参见 TmsStatementStatusEnum 枚举
  settlementStatus?: number // 结算状态，参见 TmsSettlementStatusEnum 枚举
  customerConfirmStatus?: number // 货主确认状态，参见 TmsCustomerConfirmStatusEnum 枚举
  period?: string[] // 账期
}

/** TMS 对账单 Response VO */
export interface TmsStatementRespVO {
  id: number // 编号
  no: string // 对账单号
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId: number // 往来方编号
  partyName: string // 往来方名称快照
  periodStart: string // 账期开始
  periodEnd: string // 账期截止
  dueDate?: string // 到期日
  feeAmount: number // 费用合计，单位：分
  adjustAmount: number // 调差合计，单位：分
  netAmount: number // 净额，单位：分
  paidAmount: number // 已核销金额，单位：分
  status: number // 账单状态，参见 TmsStatementStatusEnum 枚举
  settlementStatus: number // 结算状态，参见 TmsSettlementStatusEnum 枚举
  confirmUserId?: number // 确认人
  confirmUserName?: string // 确认人名称
  confirmTime?: Date // 内部确认时间
  customerConfirmStatus: number // 货主确认状态，参见 TmsCustomerConfirmStatusEnum 枚举
  disputeReason?: string // 货主异议说明
  disputeTime?: Date // 货主提异议时间
  remark?: string // 备注
  items?: TmsStatementItemRespVO[] // 对账单明细
  payments?: TmsStatementPaymentRespVO[] // 关联收付款
  createTime: Date // 创建时间
}

/** TMS 待出账往来方列表 Request VO */
export interface TmsStatementCandidatePartyReqVO {
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  periodEnd: string // 账期截止
}

/** TMS 待出账往来方 Response VO */
export interface TmsStatementCandidatePartyRespVO {
  partyId: number // 往来方编号
  partyName: string // 往来方名称快照
  feeCount: number // 待出账笔数
  feeAmount: number // 待出账金额，单位：分
  draftStatementId?: number // 已有草稿对账单编号
  draftStatementNo?: string // 已有草稿对账单号
}

/** TMS 待出账费用列表 Request VO */
export interface TmsStatementCandidateFeeReqVO {
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId: number // 往来方编号
  periodEnd: string // 账期截止
}

/** TMS 待出账费用 Response VO */
export interface TmsStatementCandidateFeeRespVO {
  id: number // 编号
  orderId?: number // 订单编号
  orderNo?: string // 订单号
  tripId?: number // 车次编号
  tripNo?: string // 派车单号
  feeType: number // 费用类型，参见 TmsFeeTypeEnum 枚举
  sourceType: number // 来源，参见 TmsFeeSourceTypeEnum 枚举
  amount: number // 金额，单位：分
  occurTime: Date // 发生时间
  remark?: string // 备注
  selectable: boolean // 是否可入账
  blockReason?: string // 不可入账原因
}

/** TMS 对账单新增/修改 Request VO */
export interface TmsStatementCreateReqVO {
  direction: number // 方向，参见 TmsFeeDirectionEnum 枚举
  partyType: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
  partyId: number // 往来方编号
  periodStart: string // 账期开始
  periodEnd: string // 账期截止
  dueDate?: string // 到期日
  feeIds: number[] // 费用编号数组
  remark?: string // 备注
}

/** TMS 对账单追加费用 Request VO */
export interface TmsStatementAddFeesReqVO {
  id: number // 编号
  feeIds: number[] // 费用编号数组
  periodEnd?: string // 账期截止
}

/** TMS 对账单移除明细 Request VO */
export interface TmsStatementItemReqVO {
  id: number // 对账单编号
  itemId: number // 明细编号
}

/** TMS 对账单新增调差 Request VO */
export interface TmsStatementAddAdjustReqVO {
  id: number // 对账单编号
  amount: number // 调差金额，单位：分，减免为负数
  adjustReason: number // 调差原因，字典 tms_statement_adjust_reason
  remark: string // 说明
}

/** TMS 对账单确认 Request VO */
export interface TmsStatementConfirmReqVO {
  id: number // 对账单编号
  expectedNetAmount: number // 页面所见净额，单位：分
}

/** TMS 对账单编号 Request VO */
export interface TmsStatementIdReqVO {
  id: number // 对账单编号
}

/** TMS 对账单明细 Response VO */
export interface TmsStatementItemRespVO {
  id: number // 编号
  itemType: number // 行类型，参见 TmsStatementItemTypeEnum 枚举
  feeId?: number // 费用编号
  amount: number // 金额，单位：分
  adjustReason?: number // 调差原因，字典 tms_statement_adjust_reason
  remark?: string // 说明
  feeType?: number // 费用类型，参见 TmsFeeTypeEnum 枚举
  orderNo?: string // 订单号
  tripNo?: string // 派车单号
  occurTime?: Date // 发生时间
}

/** TMS 对账单关联收付款 Response VO */
export interface TmsStatementPaymentRespVO {
  id: number // 编号
  no: string // 收付款单号
  status: number // 状态，参见 TmsPaymentStatusEnum 枚举
  paymentMethod: number // 收付方式，字典 tms_payment_method
  paymentTime: Date // 收付时间
  amount: number // 本单核销金额，单位：分
}

/** 查询对账单分页 */
export const getStatementPage = async (params: TmsStatementPageReqVO) => {
  return await request.get<PageResult<TmsStatementRespVO>>({ url: '/tms/statement/page', params })
}

/** 查询对账单 */
export const getStatement = async (id: number) => {
  return await request.get<TmsStatementRespVO | null>({ url: '/tms/statement/get', params: { id } })
}

/** 查询待出账的往来方列表 */
export const getCandidatePartyList = async (params: TmsStatementCandidatePartyReqVO) => {
  return await request.get<TmsStatementCandidatePartyRespVO[]>({
    url: '/tms/statement/candidate-party-list',
    params
  })
}

/** 查询待出账的费用列表 */
export const getCandidateFeeList = async (params: TmsStatementCandidateFeeReqVO) => {
  return await request.get<TmsStatementCandidateFeeRespVO[]>({
    url: '/tms/statement/candidate-fee-list',
    params
  })
}

/** 新增对账单 */
export const createStatement = async (data: TmsStatementCreateReqVO) => {
  return await request.post<number>({ url: '/tms/statement/create', data })
}

/** 新增对账单的费用 */
export const addStatementFees = async (data: TmsStatementAddFeesReqVO) => {
  return await request.put<boolean>({ url: '/tms/statement/add-fees', data })
}

/** 移除对账单的费用 */
export const removeStatementFee = async (data: TmsStatementItemReqVO) => {
  return await request.put<boolean>({ url: '/tms/statement/remove-fee', data })
}

/** 新增对账单的调差 */
export const addStatementAdjust = async (data: TmsStatementAddAdjustReqVO) => {
  return await request.post<number>({ url: '/tms/statement/add-adjust', data })
}

/** 删除对账单的调差 */
export const deleteStatementAdjust = async (params: TmsStatementItemReqVO) => {
  return await request.delete<boolean>({ url: '/tms/statement/delete-adjust', params })
}

/** 确认对账单 */
export const confirmStatement = async (data: TmsStatementConfirmReqVO) => {
  return await request.put<boolean>({ url: '/tms/statement/confirm', data })
}

/** 反确认对账单 */
export const unconfirmStatement = async (data: TmsStatementIdReqVO) => {
  return await request.put<boolean>({ url: '/tms/statement/unconfirm', data })
}

/** 删除对账单 */
export const deleteStatement = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/statement/delete', params: { id } })
}
