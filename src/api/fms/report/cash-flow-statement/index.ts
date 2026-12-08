import request from '@/config/axios'
import type {
  FmsReportFormulaUpdateReqVO,
  FmsReportItemRespVO,
  FmsReportListReqVO
} from '@/api/fms/report'
import type { FmsBalanceSheetCheckUnmappedSubjectRespVO } from '@/api/fms/report/balance-sheet'

/** FMS 现金流量表检查 Response VO */
export interface FmsCashFlowCheckRespVO {
  balanced?: boolean // 报表是否平衡
  initialBalanceBalanced?: boolean // 初始余额是否平衡
  profitLossTransferred?: boolean // 损益是否已结转
  openingDifferenceAmount?: number // 年初余额差额
  closingDifferenceAmount?: number // 期末余额差额
  unmappedSubjects: FmsBalanceSheetCheckUnmappedSubjectRespVO[] // 未纳入报表公式的科目
  balanceSheetReady?: boolean // 资产负债表是否满足现金流量表取数条件
}

/** FMS 现金流量辅助数据 Response VO */
export interface FmsCashFlowAdjustmentRespVO {
  id: number // 数据编号
  name: string // 项目名称
  rowNo: number // 行次
  formula?: string // 公式
  remark?: string // 说明
  editable: boolean // 是否可编辑
  currentAmount: number // 本期金额
  yearAmount: number // 本年累计金额
  level: number // 层级
}

/** FMS 现金流量表修改项 Request VO */
export interface FmsCashFlowStatementItemUpdateReqVO {
  id: number // 报表项目编号
  currentAmount: number // 本期金额
  yearAmount: number // 本年累计金额
}

/** FMS 现金流量表修改 Request VO */
export interface FmsCashFlowStatementUpdateReqVO {
  accountSetId: number // 账套编号
  startMonth: string // 开始会计期间
  endMonth: string // 结束会计期间
  items: FmsCashFlowStatementItemUpdateReqVO[] // 现金流量表项目
}

/** FMS 现金流量辅助数据更新项 Request VO */
export interface FmsCashFlowAdjustmentItemUpdateReqVO {
  id: number // 数据编号
  currentAmount: number // 本期金额
  yearAmount: number // 本年累计金额
}

/** FMS 现金流量辅助数据更新 Request VO */
export interface FmsCashFlowAdjustmentUpdateReqVO {
  accountSetId: number // 账套编号
  items: FmsCashFlowAdjustmentItemUpdateReqVO[] // 辅助数据项
}

/** 查询现金流量表 */
export const getCashFlowStatement = async (params: FmsReportListReqVO) => {
  return await request.get<FmsReportItemRespVO[]>({
    url: '/fms/report/cash-flow-statement/get',
    params
  })
}

/** 修改现金流量表 */
export const updateCashFlowStatement = async (data: FmsCashFlowStatementUpdateReqVO) => {
  return await request.put<boolean>({ url: '/fms/report/cash-flow-statement/update', data })
}

/** 导出现金流量表 Excel */
export const exportCashFlowStatement = async (params: FmsReportListReqVO) => {
  return await request.download<Blob>({
    url: '/fms/report/cash-flow-statement/export-excel',
    params
  })
}

/** 检查现金流量表 */
export const checkCashFlowStatement = async (params: FmsReportListReqVO) => {
  return await request.get<FmsCashFlowCheckRespVO>({
    url: '/fms/report/cash-flow-statement/check',
    params
  })
}

/** 查询现金流量辅助数据列表 */
export const getCashFlowAdjustmentList = async (params: FmsReportListReqVO) => {
  return await request.get<FmsCashFlowAdjustmentRespVO[]>({
    url: '/fms/report/cash-flow-statement/adjustment/list',
    params
  })
}

/** 修改现金流量辅助数据 */
export const updateCashFlowAdjustment = async (data: FmsCashFlowAdjustmentUpdateReqVO) => {
  return await request.put<boolean>({
    url: '/fms/report/cash-flow-statement/adjustment/update',
    data
  })
}

/** 修改现金流量辅助数据公式 */
export const updateCashFlowAdjustmentFormula = async (data: FmsReportFormulaUpdateReqVO) => {
  return await request.put<boolean>({
    url: '/fms/report/cash-flow-statement/adjustment/update-formula',
    data
  })
}
