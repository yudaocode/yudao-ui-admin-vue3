/** FMS 财务报表查询 Request VO */
export interface FmsReportListReqVO {
  accountSetId: number // 账套编号
  startMonth: string // 开始会计期间
  endMonth: string // 结束会计期间
}

/** FMS 财务报表项目 Response VO */
export interface FmsReportItemRespVO {
  id: number // 配置编号
  name: string // 项目名称
  rowNo?: number // 行次
  level?: number // 层级
  editable?: boolean // 是否可编辑
  formula?: string // 公式
  openingAmount?: number // 期初金额
  closingAmount?: number // 期末金额
  yearAmount?: number // 本年累计金额
  currentAmount?: number // 本期金额
}

/** FMS 报表公式项 Request VO */
export interface FmsReportFormulaUpdateFormulaReqVO {
  subjectId: number // 科目编号
  operator: string // 运算符
  rules: number // 取数规则，参见 FmsFormulaRuleEnum 枚举
}

/** FMS 报表公式更新 Request VO */
export interface FmsReportFormulaUpdateReqVO {
  accountSetId: number // 账套编号
  id: number // 配置编号
  formulas: FmsReportFormulaUpdateFormulaReqVO[] // 公式项数组
}
