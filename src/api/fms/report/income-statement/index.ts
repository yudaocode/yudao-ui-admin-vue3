import request from '@/config/axios'
import type {
  FmsReportFormulaUpdateReqVO,
  FmsReportItemRespVO,
  FmsReportListReqVO
} from '@/api/fms/report'

/** FMS 未纳入报表公式的科目 Response VO */
export interface FmsIncomeStatementCheckUnmappedSubjectRespVO {
  id: number // 科目编号
  code: string // 科目编码
  name: string // 科目名称
}

/** FMS 利润表检查 Response VO */
export interface FmsIncomeStatementCheckRespVO {
  balanced?: boolean // 净利润与未分配利润变动是否一致
  differenceAmount?: number // 利润表与资产负债表勾稽差额
  unmappedSubjects: FmsIncomeStatementCheckUnmappedSubjectRespVO[] // 未纳入报表公式的科目
}

/** 查询利润表 */
export const getIncomeStatement = async (params: FmsReportListReqVO) => {
  return await request.get<FmsReportItemRespVO[]>({
    url: '/fms/report/income-statement/get',
    params
  })
}

/** 导出利润表 Excel */
export const exportIncomeStatement = async (params: FmsReportListReqVO) => {
  return await request.download<Blob>({ url: '/fms/report/income-statement/export-excel', params })
}

/** 修改利润表公式 */
export const updateIncomeStatementFormula = async (data: FmsReportFormulaUpdateReqVO) => {
  return await request.put<boolean>({ url: '/fms/report/income-statement/update', data })
}

/** 检查利润表 */
export const checkIncomeStatement = async (params: FmsReportListReqVO) => {
  return await request.get<FmsIncomeStatementCheckRespVO>({
    url: '/fms/report/income-statement/check',
    params
  })
}
