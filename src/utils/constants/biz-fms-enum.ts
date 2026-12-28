// ========== FMS 财务 ==========

/** 科目类型 */
export const FMS_SUBJECT_TYPE = {
  ASSET: 1, // 资产
  LIABILITY: 2, // 负债
  EQUITY: 3, // 权益
  COST: 4, // 成本
  PROFIT_LOSS: 5, // 损益
  COMMON: 6 // 共同
} as const

export const FMS_SUBJECT_PARENT_ID_ROOT = 0 // 根科目编号

export const FMS_SUBJECT_TYPE_OPTIONS = [
  { label: '资产', value: FMS_SUBJECT_TYPE.ASSET },
  { label: '负债', value: FMS_SUBJECT_TYPE.LIABILITY },
  { label: '权益', value: FMS_SUBJECT_TYPE.EQUITY },
  { label: '成本', value: FMS_SUBJECT_TYPE.COST },
  { label: '损益', value: FMS_SUBJECT_TYPE.PROFIT_LOSS }
] as const // 科目类型选项

/** 借贷方向 */
export const FMS_DEBIT_CREDIT_DIRECTION = {
  DEBIT: 1, // 借
  CREDIT: 2 // 贷
} as const

/** 科目状态 */
export const FMS_SUBJECT_STATUS = {
  ENABLED: 0, // 启用
  DISABLED: 1 // 停用
} as const

export const FMS_ACCOUNTING_STANDARD_OPTIONS = [
  { label: '小企业会计准则（2013 年颁）', value: 1 }
] as const // 会计制度选项

/** 币别编码 */
export const FMS_CURRENCY_CODE = {
  RMB: 'RMB' // 人民币
} as const

export const FMS_CURRENCY_OPTIONS = [
  { label: '人民币（RMB）', value: FMS_CURRENCY_CODE.RMB }
] as const // 币别选项

/** 账簿余额方向模式 */
export const FMS_LEDGER_BALANCE_MODE = {
  SAME_AS_SUBJECT: 1, // 与科目方向相同
  OPPOSITE_TO_SUBJECT: 2 // 与科目方向相反
} as const

export const FMS_LEDGER_BALANCE_MODE_OPTIONS = [
  { label: '与科目方向相同', value: FMS_LEDGER_BALANCE_MODE.SAME_AS_SUBJECT },
  {
    label: '与科目方向相反',
    value: FMS_LEDGER_BALANCE_MODE.OPPOSITE_TO_SUBJECT
  }
] as const // 账簿余额方向模式选项

/** 科目余额表节点类型 */
export const FMS_SUBJECT_BALANCE_NODE_TYPE = {
  SUBJECT: 1, // 科目节点
  AUXILIARY_COMBINATION: 2 // 辅助核算组合节点
} as const

export const FMS_DEFAULT_SUBJECT_LEVEL = 4 // 科目层级与编码规则默认值
export const FMS_DEFAULT_SUBJECT_CODE_RULE = '4-2-2-2'
export const FMS_SUBJECT_LEVEL_MIN = 1
export const FMS_SUBJECT_LEVEL_MAX = 8
export const FMS_SUBJECT_CODE_LENGTH_MIN = 2
export const FMS_SUBJECT_CODE_LENGTH_MAX = 5

/** 辅助核算类别 */
export const FMS_AUXILIARY_TYPE = {
  CUSTOMER: 1, // 客户
  SUPPLIER: 2, // 供应商
  EMPLOYEE: 3, // 职员
  PROJECT: 4, // 项目
  DEPARTMENT: 5, // 部门
  INVENTORY: 6, // 存货
  CUSTOM: 7 // 自定义
} as const

export const FMS_AUXILIARY_TYPE_OPTIONS = [
  { label: '客户', value: FMS_AUXILIARY_TYPE.CUSTOMER },
  { label: '供应商', value: FMS_AUXILIARY_TYPE.SUPPLIER },
  { label: '职员', value: FMS_AUXILIARY_TYPE.EMPLOYEE },
  { label: '项目', value: FMS_AUXILIARY_TYPE.PROJECT },
  { label: '部门', value: FMS_AUXILIARY_TYPE.DEPARTMENT },
  { label: '存货', value: FMS_AUXILIARY_TYPE.INVENTORY },
  { label: '自定义', value: FMS_AUXILIARY_TYPE.CUSTOM }
] as const // 辅助核算类别选项

/** 凭证状态 */
export const FMS_VOUCHER_STATUS = {
  PENDING_REVIEW: 0, // 待审核
  APPROVED: 1 // 已审核
} as const

export const FMS_VOUCHER_STATUS_OPTIONS = [
  { label: '待审核', value: FMS_VOUCHER_STATUS.PENDING_REVIEW },
  { label: '已审核', value: FMS_VOUCHER_STATUS.APPROVED }
] as const // 凭证状态选项

export const FMS_VOUCHER_ATTACHMENT_FILE_TYPES: string[] = ['jpg', 'jpeg', 'png', 'bmp'] // 凭证附件允许上传的文件类型

/** 凭证整理方式 */
export const FMS_VOUCHER_TIDY_TYPE = {
  FILL_GAPS: 1, // 按凭证号顺次前移补齐断号
  REORDER_BY_TIME: 2 // 按凭证日期重新顺次编号
} as const

/** 报表公式取数规则 */
export const FMS_FORMULA_RULE = {
  BALANCE: 0, // 余额
  DEBIT_BALANCE: 1, // 借方余额
  CREDIT_BALANCE: 2, // 贷方余额
  SUBJECT_DEBIT_BALANCE: 3, // 科目借方余额
  SUBJECT_CREDIT_BALANCE: 4, // 科目贷方余额
  DEBIT_AMOUNT: 5, // 借方发生额
  CREDIT_AMOUNT: 6, // 贷方发生额
  PROFIT_LOSS_AMOUNT: 7 // 损益发生额
} as const

/** 期末结账类型 */
export const FMS_CLOSING_TYPE = {
  REGULAR: 1, // 常规结账
  PROFIT_LOSS: 2, // 结转损益
  UNPAID_VAT: 3, // 转出未交增值税
  LOCAL_TAX: 4, // 计提地税
  INCOME_TAX: 5 // 计提所得税
} as const

/** 结账模板分类 */
export const FMS_CLOSING_TEMPLATE_CATEGORY = {
  DAILY_EXPENSE: 1, // 日常开支
  PURCHASE_SALE: 2, // 采购销售
  CURRENT_ACCOUNT: 3, // 往来款
  TRANSFER_BUSINESS: 4 // 转账业务
} as const

export const FMS_CLOSING_TEMPLATE_CATEGORY_OPTIONS = [
  { label: '日常开支', value: FMS_CLOSING_TEMPLATE_CATEGORY.DAILY_EXPENSE },
  { label: '采购销售', value: FMS_CLOSING_TEMPLATE_CATEGORY.PURCHASE_SALE },
  { label: '往来款', value: FMS_CLOSING_TEMPLATE_CATEGORY.CURRENT_ACCOUNT },
  { label: '转账业务', value: FMS_CLOSING_TEMPLATE_CATEGORY.TRANSFER_BUSINESS }
] as const // 结账模板分类选项

/** 结账取数时间类型 */
export const FMS_CLOSING_TIME_TYPE = {
  PERIOD_END: 1, // 期末
  PERIOD_BEGIN: 2, // 期初
  YEAR_BEGIN: 3 // 年初
} as const

export const FMS_CLOSING_TIME_TYPE_OPTIONS = [
  { label: '期末', value: FMS_CLOSING_TIME_TYPE.PERIOD_END },
  { label: '期初', value: FMS_CLOSING_TIME_TYPE.PERIOD_BEGIN },
  { label: '年初', value: FMS_CLOSING_TIME_TYPE.YEAR_BEGIN }
] as const // 结账取数时间类型选项

/** 结转损益凭证类型 */
export const FMS_CLOSING_VOUCHER_TYPE = {
  SEPARATE_GAIN_AND_LOSS: 1, // 收益和损失分开结转
  COMBINED_GAIN_AND_LOSS: 2 // 收益和损失同时结转
} as const

export const FMS_CLOSING_VOUCHER_TYPE_OPTIONS = [
  {
    label: '收益和损失分开结转（分别生成收益凭证和损失凭证）',
    value: FMS_CLOSING_VOUCHER_TYPE.SEPARATE_GAIN_AND_LOSS
  },
  {
    label: '收益和损失同时结转',
    value: FMS_CLOSING_VOUCHER_TYPE.COMBINED_GAIN_AND_LOSS
  }
] as const // 结转损益凭证类型选项

/** 报表类型 */
export const FMS_REPORT_TYPE = {
  BALANCE_SHEET: 1, // 资产负债表
  INCOME_STATEMENT: 2, // 利润表
  CASH_FLOW_STATEMENT: 3 // 现金流量表
} as const

/** 首页财务指标取数报表类型 */
export const FMS_FINANCE_INDICATOR_TYPE = {
  BALANCE_SHEET: FMS_REPORT_TYPE.BALANCE_SHEET, // 资产负债表
  INCOME_STATEMENT: FMS_REPORT_TYPE.INCOME_STATEMENT // 利润表
} as const

export const FMS_BALANCE_FORMULA_RULE_OPTIONS = [
  { label: '余额', value: FMS_FORMULA_RULE.BALANCE },
  { label: '借方余额', value: FMS_FORMULA_RULE.DEBIT_BALANCE },
  { label: '贷方余额', value: FMS_FORMULA_RULE.CREDIT_BALANCE },
  { label: '科目借方余额', value: FMS_FORMULA_RULE.SUBJECT_DEBIT_BALANCE },
  { label: '科目贷方余额', value: FMS_FORMULA_RULE.SUBJECT_CREDIT_BALANCE }
] as const // 资产负债表公式取数规则选项

export const FMS_INCOME_FORMULA_RULE_OPTIONS = [
  { label: '借方发生额', value: FMS_FORMULA_RULE.DEBIT_AMOUNT },
  { label: '贷方发生额', value: FMS_FORMULA_RULE.CREDIT_AMOUNT },
  { label: '损益发生额', value: FMS_FORMULA_RULE.PROFIT_LOSS_AMOUNT }
] as const // 利润表公式取数规则选项

// ========== FMS 账套成员 ==========

/** FMS 账套用户权限级别枚举 */
export enum FmsAccountUserLevelEnum {
  OWNER = 1, // 主管
  READ = 2, // 查看者
  WRITE = 3 // 会计
}
