import request from '@/config/axios'
import type { FmsReportFormulaUpdateReqVO, FmsReportListReqVO } from '@/api/fms/report'

/** FMS 资产负债表行 Response VO */
export interface FmsBalanceSheetRowRespVO {
  rowId?: number // 行编号
  assetId?: number // 资产项目配置编号
  assetName?: string // 资产项目名称
  assetRowNo?: number // 资产项目行次
  assetClosingAmount?: number // 资产项目期末余额
  assetOpeningAmount?: number // 资产项目年初余额
  assetLevel?: number // 资产项目层级
  assetEditable?: boolean // 资产项目是否可编辑
  assetFormula?: string // 资产项目公式
  liabilityId?: number // 负债和所有者权益项目配置编号
  liabilityName?: string // 负债和所有者权益项目名称
  liabilityRowNo?: number // 负债和所有者权益项目行次
  liabilityClosingAmount?: number // 负债和所有者权益项目期末余额
  liabilityOpeningAmount?: number // 负债和所有者权益项目年初余额
  liabilityLevel?: number // 负债和所有者权益项目层级
  liabilityEditable?: boolean // 负债和所有者权益项目是否可编辑
  liabilityFormula?: string // 负债和所有者权益项目公式
}

/** FMS 未纳入报表公式的科目 Response VO */
export interface FmsBalanceSheetCheckUnmappedSubjectRespVO {
  id: number // 科目编号
  code: string // 科目编码
  name: string // 科目名称
}

/** FMS 资产负债表检查 Response VO */
export interface FmsBalanceSheetCheckRespVO {
  balanced?: boolean // 报表是否平衡
  initialBalanceBalanced?: boolean // 初始余额是否平衡
  profitLossTransferred?: boolean // 损益是否已结转
  openingDifferenceAmount?: number // 年初余额差额
  closingDifferenceAmount?: number // 期末余额差额
  unmappedSubjects: FmsBalanceSheetCheckUnmappedSubjectRespVO[] // 未纳入报表公式的科目
}

/** 查询资产负债表 */
export const getBalanceSheet = async (params: FmsReportListReqVO) => {
  return await request.get<FmsBalanceSheetRowRespVO[]>({
    url: '/fms/report/balance-sheet/get',
    params
  })
}

/** 导出资产负债表 Excel */
export const exportBalanceSheet = async (params: FmsReportListReqVO) => {
  return await request.download<Blob>({ url: '/fms/report/balance-sheet/export-excel', params })
}

/** 修改资产负债表公式 */
export const updateBalanceSheetFormula = async (data: FmsReportFormulaUpdateReqVO) => {
  return await request.put<boolean>({ url: '/fms/report/balance-sheet/update', data })
}

/** 检查资产负债表 */
export const checkBalanceSheet = async (params: FmsReportListReqVO) => {
  return await request.get<FmsBalanceSheetCheckRespVO>({
    url: '/fms/report/balance-sheet/check',
    params
  })
}
