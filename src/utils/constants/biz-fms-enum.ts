// ========== FMS 财务 ==========

export const FMS_SUBJECT_TYPE = {
  ASSET: 1,
  LIABILITY: 2,
  EQUITY: 3,
  COST: 4,
  PROFIT_LOSS: 5,
  COMMON: 6
} as const

export const FMS_DEBIT_CREDIT_DIRECTION = {
  DEBIT: 1,
  CREDIT: 2
} as const

export const FMS_SUBJECT_STATUS = {
  ENABLED: 0,
  DISABLED: 1
} as const

export const FMS_ACCOUNTING_STANDARD_OPTIONS = [
  { label: '小企业会计准则（2013 年颁）', value: 1 }
] as const

export const FMS_LEDGER_BALANCE_MODE = {
  SAME_AS_SUBJECT: 1,
  OPPOSITE_TO_SUBJECT: 2
} as const

export const FMS_DEFAULT_SUBJECT_LEVEL = 4

export const FMS_DEFAULT_SUBJECT_CODE_RULE = '4-2-2-2'

export const FMS_SUBJECT_LEVEL_MAX = 8

export const FMS_VOUCHER_STATUS = {
  PENDING_REVIEW: 0,
  APPROVED: 1
} as const

export const FMS_FORMULA_RULE = {
  BALANCE: 0,
  DEBIT_BALANCE: 1,
  CREDIT_BALANCE: 2,
  SUBJECT_DEBIT_BALANCE: 3,
  SUBJECT_CREDIT_BALANCE: 4,
  DEBIT_AMOUNT: 5,
  CREDIT_AMOUNT: 6,
  PROFIT_LOSS_AMOUNT: 7
} as const

export const FMS_REPORT_TYPE = {
  BALANCE_SHEET: 1,
  INCOME_STATEMENT: 2,
  CASH_FLOW_STATEMENT: 3
} as const

// ========== FMS 账套成员 ==========

/** FMS 账套用户权限级别枚举 */
export enum FmsAccountUserLevelEnum {
  OWNER = 1, // 主管
  READ = 2, // 查看者
  WRITE = 3 // 会计
}
