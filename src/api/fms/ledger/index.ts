import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import request from '@/config/axios'

/** FMS 账簿列表查询 Request VO */
export interface FmsLedgerListReqVO {
  accountSetId: number // 账套编号
  startMonth: string // 开始会计期间
  endMonth: string // 结束会计期间
  subjectId?: number // 科目编号
  startSubjectId?: number // 起始科目编号
  endSubjectId?: number // 结束科目编号
  minLevel?: number // 最小科目级次
  maxLevel?: number // 最大科目级次
}

/** FMS 核算项目账簿列表查询 Request VO */
export interface FmsLedgerAuxiliaryListReqVO {
  accountSetId: number // 账套编号
  startMonth: string // 开始会计期间
  endMonth: string // 结束会计期间
  auxiliaryTypeId: number // 辅助核算类别编号
  subjectId?: number // 科目编号
  auxiliaryItemId?: number // 辅助核算项目编号
}

/** FMS 账簿明细 Response VO */
export interface FmsLedgerDetailRespVO {
  rowType?: number // 行类型：1 期初余额，2 凭证分录，3 本期合计，4 本年累计，5 期末余额（仅多栏账）
  entryId?: number // 分录编号
  entrySubjectId?: number // 分录科目编号
  subjectId?: number // 科目编号
  subjectCode?: string // 科目编码
  subjectName?: string // 科目名称
  period?: string // 会计期间
  accountDate?: string // 日期
  voucherId?: number // 凭证编号
  voucherNumber?: string // 凭证字号
  digest?: string // 摘要
  debitAmount?: number // 借方金额
  creditAmount?: number // 贷方金额
  balanceDirection?: string // 余额方向
  balance?: number // 余额
  debitQuantity?: number // 借方数量
  creditQuantity?: number // 贷方数量
  balanceQuantity?: number // 结存数量
  unitPrice?: number // 单价
  quantityUnit?: string // 计量单位
  columnAmounts?: Record<number, number> // 多栏账科目金额，key 为科目编号
}

/** FMS 总账 Response VO */
export interface FmsLedgerGeneralRespVO {
  rowType?: number // 行类型：1 期初余额，3 本期合计，4 本年累计
  subjectId?: number // 科目编号
  subjectCode?: string // 科目编码
  subjectName?: string // 科目名称
  period?: string // 会计期间
  digest?: string // 摘要
  debitAmount?: number // 借方金额
  creditAmount?: number // 贷方金额
  balanceDirection?: string // 余额方向
  balance?: number // 余额
}

/** FMS 科目余额 Response VO */
export interface FmsLedgerSubjectBalanceRespVO {
  nodeKey?: string // 节点唯一键
  nodeType?: number // 节点类型：1 科目，2 辅助核算组合
  subjectId?: number // 科目编号
  assistCombinationId?: number // 辅助核算组合编号
  subjectCode?: string // 科目编码
  subjectName?: string // 科目名称
  level?: number // 科目级次
  quantityAccounting?: boolean // 是否启用数量核算
  quantityUnit?: string // 计量单位
  openingDebitAmount?: number // 期初借方余额
  openingCreditAmount?: number // 期初贷方余额
  openingBalanceDirection?: string // 期初余额方向
  openingQuantity?: number // 期初数量
  openingUnitPrice?: number // 期初单价
  periodDebitAmount?: number // 本期借方发生额
  periodCreditAmount?: number // 本期贷方发生额
  periodDebitQuantity?: number // 本期借方数量
  periodCreditQuantity?: number // 本期贷方数量
  yearDebitAmount?: number // 本年累计借方发生额
  yearCreditAmount?: number // 本年累计贷方发生额
  yearDebitQuantity?: number // 本年累计借方数量
  yearCreditQuantity?: number // 本年累计贷方数量
  endingDebitAmount?: number // 期末借方余额
  endingCreditAmount?: number // 期末贷方余额
  endingBalanceDirection?: string // 期末余额方向
  endingQuantity?: number // 期末数量
  endingUnitPrice?: number // 期末单价
  children?: FmsLedgerSubjectBalanceRespVO[] // 下级科目
}

/** FMS 多栏账 Response VO */
export interface FmsLedgerMultiColumnRespVO {
  columns: {
    subjectId: number // 科目编号
    subjectCode: string // 科目编码
    subjectName: string // 科目名称
    balanceDirection: number // 余额方向，参见 FmsDebitCreditDirectionEnum 枚举
  }[] // 动态科目列
  rows: FmsLedgerDetailRespVO[] // 账簿行
}

/** FMS 核算项目明细账 Response VO */
export interface FmsLedgerAuxiliaryDetailRespVO {
  rowType?: number // 行类型：1 期初余额，2 凭证分录，3 本期合计，4 本年累计
  entryId?: number // 分录编号
  subjectId?: number // 科目编号
  subjectCode?: string // 科目编码
  subjectName?: string // 科目名称
  period?: string // 会计期间
  accountDate?: string // 日期
  voucherId?: number // 凭证编号
  voucherNumber?: string // 凭证字号
  digest?: string // 摘要
  debitAmount?: number // 借方金额
  creditAmount?: number // 贷方金额
  balanceDirection?: string // 余额方向
  balance?: number // 余额
}

/** FMS 核算项目余额 Response VO */
export interface FmsLedgerAuxiliaryBalanceRespVO {
  auxiliaryItemId: number // 辅助核算项目编号
  code: string // 编码
  name: string // 项目名称
  openingDebitAmount: number // 期初借方余额
  openingCreditAmount: number // 期初贷方余额
  periodDebitAmount: number // 本期借方发生额
  periodCreditAmount: number // 本期贷方发生额
  yearDebitAmount: number // 本年累计借方发生额
  yearCreditAmount: number // 本年累计贷方发生额
  endingDebitAmount: number // 期末借方余额
  endingCreditAmount: number // 期末贷方余额
}

/** FMS 数量金额明细账 Response VO */
export interface FmsLedgerQuantityDetailRespVO {
  rowType?: number // 行类型：1 期初余额，2 凭证分录，3 本期合计，4 本年累计
  entryId?: number // 分录编号
  subjectId?: number // 科目编号
  subjectCode?: string // 科目编码
  subjectName?: string // 科目名称
  period?: string // 会计期间
  accountDate?: string // 日期
  voucherId?: number // 凭证编号
  voucherNumber?: string // 凭证字号
  digest?: string // 摘要
  debitAmount: number // 借方金额
  creditAmount: number // 贷方金额
  balanceDirection?: string // 余额方向
  balance: number // 余额
  debitQuantity?: number // 借方数量
  creditQuantity?: number // 贷方数量
  balanceQuantity?: number // 结存数量
  unitPrice?: number // 单价
  openingUnitPrice?: number // 期初单价，仅期初余额行
  periodUnitPrice?: number // 本期单价，凭证分录行和本期合计行
  yearUnitPrice?: number // 本年累计单价，仅本年累计行
  endingUnitPrice?: number // 期末单价
  quantityUnit?: string // 计量单位
}

/** FMS 数量金额总账 Response VO */
export interface FmsLedgerQuantityGeneralRespVO {
  subjectId?: number // 科目编号
  subjectCode?: string // 科目编码
  subjectName?: string // 科目名称
  level?: number // 科目级次
  quantityAccounting?: boolean // 是否启用数量核算
  quantityUnit?: string // 计量单位
  openingBalanceDirection?: string // 期初余额方向
  openingQuantity?: number // 期初数量
  openingUnitPrice?: number // 期初单价
  openingDebitAmount?: number // 期初借方余额
  openingCreditAmount?: number // 期初贷方余额
  openingAmount?: number // 期初金额
  periodDebitQuantity?: number // 本期借方数量
  periodDebitAmount?: number // 本期借方发生额
  periodCreditQuantity?: number // 本期贷方数量
  periodCreditAmount?: number // 本期贷方发生额
  yearDebitQuantity?: number // 本年累计借方数量
  yearDebitAmount?: number // 本年累计借方发生额
  yearCreditQuantity?: number // 本年累计贷方数量
  yearCreditAmount?: number // 本年累计贷方发生额
  endingBalanceDirection?: string // 期末余额方向
  endingQuantity?: number // 期末数量
  endingUnitPrice?: number // 期末单价
  endingDebitAmount?: number // 期末借方余额
  endingCreditAmount?: number // 期末贷方余额
  endingAmount?: number // 期末金额
  children?: FmsLedgerQuantityGeneralRespVO[] // 下级科目
}

/** 查询明细账列表 */
export const getLedgerDetailList = async (params: FmsLedgerListReqVO) => {
  return await request.get<FmsLedgerDetailRespVO[]>({ url: '/fms/ledger/detail/list', params })
}

/** 查询指定期间有发生额的明细账科目列表 */
export const getLedgerDetailSubjectList = async (params: FmsLedgerListReqVO) => {
  return await request.get<FmsSubjectRespVO[]>({ url: '/fms/ledger/detail/subject-list', params })
}

/** 导出明细账 Excel */
export const exportLedgerDetail = async (params: FmsLedgerListReqVO) => {
  return await request.download<Blob>({ url: '/fms/ledger/detail/export-excel', params })
}

/** 查询总账列表 */
export const getLedgerGeneralList = async (params: FmsLedgerListReqVO) => {
  return await request.get<FmsLedgerGeneralRespVO[]>({ url: '/fms/ledger/general/list', params })
}

/** 导出总账 Excel */
export const exportLedgerGeneral = async (params: FmsLedgerListReqVO) => {
  return await request.download<Blob>({ url: '/fms/ledger/general/export-excel', params })
}

/** 查询科目余额列表 */
export const getLedgerSubjectBalanceList = async (params: FmsLedgerListReqVO) => {
  return await request.get<FmsLedgerSubjectBalanceRespVO[]>({
    url: '/fms/ledger/subject-balance/list',
    params
  })
}

/** 导出科目余额表 Excel */
export const exportLedgerSubjectBalance = async (params: FmsLedgerListReqVO) => {
  return await request.download<Blob>({ url: '/fms/ledger/subject-balance/export-excel', params })
}

/** 查询多栏账 */
export const getLedgerMultiColumn = async (params: FmsLedgerListReqVO) => {
  return await request.get<FmsLedgerMultiColumnRespVO>({
    url: '/fms/ledger/multi-column/list',
    params
  })
}

/** 导出多栏账 Excel */
export const exportLedgerMultiColumn = async (params: FmsLedgerListReqVO) => {
  return await request.download<Blob>({ url: '/fms/ledger/multi-column/export-excel', params })
}

/** 查询核算项目明细账列表 */
export const getLedgerAuxiliaryDetailList = async (params: FmsLedgerAuxiliaryListReqVO) => {
  return await request.get<FmsLedgerAuxiliaryDetailRespVO[]>({
    url: '/fms/ledger/auxiliary-detail/list',
    params
  })
}

/** 导出核算项目明细账 Excel */
export const exportLedgerAuxiliaryDetail = async (params: FmsLedgerAuxiliaryListReqVO) => {
  return await request.download<Blob>({ url: '/fms/ledger/auxiliary-detail/export-excel', params })
}

/** 查询核算项目余额列表 */
export const getLedgerAuxiliaryBalanceList = async (params: FmsLedgerAuxiliaryListReqVO) => {
  return await request.get<FmsLedgerAuxiliaryBalanceRespVO[]>({
    url: '/fms/ledger/auxiliary-balance/list',
    params
  })
}

/** 导出核算项目余额表 Excel */
export const exportLedgerAuxiliaryBalance = async (params: FmsLedgerAuxiliaryListReqVO) => {
  return await request.download<Blob>({ url: '/fms/ledger/auxiliary-balance/export-excel', params })
}

/** 查询数量金额明细账列表 */
export const getLedgerQuantityDetailList = async (params: FmsLedgerListReqVO) => {
  return await request.get<FmsLedgerQuantityDetailRespVO[]>({
    url: '/fms/ledger/quantity-detail/list',
    params
  })
}

/** 导出数量金额明细账 Excel */
export const exportLedgerQuantityDetail = async (params: FmsLedgerListReqVO) => {
  return await request.download<Blob>({ url: '/fms/ledger/quantity-detail/export-excel', params })
}

/** 查询数量金额总账列表 */
export const getLedgerQuantityGeneralList = async (params: FmsLedgerListReqVO) => {
  return await request.get<FmsLedgerQuantityGeneralRespVO[]>({
    url: '/fms/ledger/quantity-general/list',
    params
  })
}

/** 导出数量金额总账 Excel */
export const exportLedgerQuantityGeneral = async (params: FmsLedgerListReqVO) => {
  return await request.download<Blob>({ url: '/fms/ledger/quantity-general/export-excel', params })
}
