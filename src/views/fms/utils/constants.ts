import {
  FMS_FORMULA_RULE,
  FMS_LEDGER_BALANCE_MODE,
  FMS_REPORT_TYPE,
  FMS_SUBJECT_TYPE,
  FMS_VOUCHER_STATUS
} from '@/utils/constants'

/** 根科目编号 */
export const FMS_SUBJECT_PARENT_ID_ROOT = 0

export const FMS_SUBJECT_TYPE_OPTIONS = [
  { label: '资产', value: FMS_SUBJECT_TYPE.ASSET },
  { label: '负债', value: FMS_SUBJECT_TYPE.LIABILITY },
  { label: '权益', value: FMS_SUBJECT_TYPE.EQUITY },
  { label: '成本', value: FMS_SUBJECT_TYPE.COST },
  { label: '损益', value: FMS_SUBJECT_TYPE.PROFIT_LOSS }
] as const

export const FMS_CURRENCY_CODE = {
  RMB: 'RMB'
} as const

export const FMS_CURRENCY_OPTIONS = [
  { label: '人民币（RMB）', value: FMS_CURRENCY_CODE.RMB }
] as const

export const FMS_LEDGER_BALANCE_MODE_OPTIONS = [
  { label: '与科目方向相同', value: FMS_LEDGER_BALANCE_MODE.SAME_AS_SUBJECT },
  { label: '与科目方向相反', value: FMS_LEDGER_BALANCE_MODE.OPPOSITE_TO_SUBJECT }
] as const

/** 科目余额表节点类型 */
export const FMS_SUBJECT_BALANCE_NODE_TYPE = {
  SUBJECT: 1,
  AUXILIARY_COMBINATION: 2
} as const
export const FMS_SUBJECT_LEVEL_MIN = 1
export const FMS_SUBJECT_CODE_LENGTH_MIN = 2
export const FMS_SUBJECT_CODE_LENGTH_MAX = 5

export const FMS_AUXILIARY_TYPE = {
  CUSTOMER: 1,
  SUPPLIER: 2,
  EMPLOYEE: 3,
  PROJECT: 4,
  DEPARTMENT: 5,
  INVENTORY: 6,
  CUSTOM: 7
} as const

export const FMS_AUXILIARY_TYPE_OPTIONS = [
  { label: '客户', value: FMS_AUXILIARY_TYPE.CUSTOMER },
  { label: '供应商', value: FMS_AUXILIARY_TYPE.SUPPLIER },
  { label: '职员', value: FMS_AUXILIARY_TYPE.EMPLOYEE },
  { label: '项目', value: FMS_AUXILIARY_TYPE.PROJECT },
  { label: '部门', value: FMS_AUXILIARY_TYPE.DEPARTMENT },
  { label: '存货', value: FMS_AUXILIARY_TYPE.INVENTORY },
  { label: '自定义', value: FMS_AUXILIARY_TYPE.CUSTOM }
] as const

export const FMS_VOUCHER_STATUS_OPTIONS = [
  { label: '待审核', value: FMS_VOUCHER_STATUS.PENDING_REVIEW },
  { label: '已审核', value: FMS_VOUCHER_STATUS.APPROVED }
] as const

/** 凭证附件允许上传的文件类型 */
export const FMS_VOUCHER_ATTACHMENT_FILE_TYPES: string[] = ['jpg', 'jpeg', 'png', 'bmp']

/** 凭证金额位数 */
export const FMS_VOUCHER_MONEY_UNITS = [
  '亿',
  '千',
  '百',
  '十',
  '万',
  '千',
  '百',
  '十',
  '元',
  '角',
  '分'
] as const

/** 凭证整理方式 */
export const FMS_VOUCHER_TIDY_TYPE = {
  FILL_GAPS: 1,
  REORDER_BY_TIME: 2
} as const

export const FMS_CLOSING_TYPE = {
  REGULAR: 1,
  PROFIT_LOSS: 2,
  UNPAID_VAT: 3,
  LOCAL_TAX: 4,
  INCOME_TAX: 5
} as const

export const FMS_CLOSING_TEMPLATE_CATEGORY = {
  DAILY_EXPENSE: 1,
  PURCHASE_SALE: 2,
  CURRENT_ACCOUNT: 3,
  TRANSFER_BUSINESS: 4
} as const

export const FMS_CLOSING_TEMPLATE_CATEGORY_OPTIONS = [
  { label: '日常开支', value: FMS_CLOSING_TEMPLATE_CATEGORY.DAILY_EXPENSE },
  { label: '采购销售', value: FMS_CLOSING_TEMPLATE_CATEGORY.PURCHASE_SALE },
  { label: '往来款', value: FMS_CLOSING_TEMPLATE_CATEGORY.CURRENT_ACCOUNT },
  { label: '转账业务', value: FMS_CLOSING_TEMPLATE_CATEGORY.TRANSFER_BUSINESS }
] as const

export const FMS_CLOSING_TIME_TYPE = {
  PERIOD_END: 1,
  PERIOD_BEGIN: 2,
  YEAR_BEGIN: 3
} as const

export const FMS_CLOSING_TIME_TYPE_OPTIONS = [
  { label: '期末', value: FMS_CLOSING_TIME_TYPE.PERIOD_END },
  { label: '期初', value: FMS_CLOSING_TIME_TYPE.PERIOD_BEGIN },
  { label: '年初', value: FMS_CLOSING_TIME_TYPE.YEAR_BEGIN }
] as const

export const FMS_CLOSING_VOUCHER_TYPE = {
  SEPARATE_GAIN_AND_LOSS: 1,
  COMBINED_GAIN_AND_LOSS: 2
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
] as const

/** 首页财务指标取数报表类型 */
export const FMS_FINANCE_INDICATOR_TYPE = {
  BALANCE_SHEET: FMS_REPORT_TYPE.BALANCE_SHEET,
  INCOME_STATEMENT: FMS_REPORT_TYPE.INCOME_STATEMENT
} as const

export const FMS_BALANCE_FORMULA_RULE_OPTIONS = [
  { label: '余额', value: FMS_FORMULA_RULE.BALANCE },
  { label: '借方余额', value: FMS_FORMULA_RULE.DEBIT_BALANCE },
  { label: '贷方余额', value: FMS_FORMULA_RULE.CREDIT_BALANCE },
  { label: '科目借方余额', value: FMS_FORMULA_RULE.SUBJECT_DEBIT_BALANCE },
  { label: '科目贷方余额', value: FMS_FORMULA_RULE.SUBJECT_CREDIT_BALANCE }
] as const

export const FMS_INCOME_FORMULA_RULE_OPTIONS = [
  { label: '借方发生额', value: FMS_FORMULA_RULE.DEBIT_AMOUNT },
  { label: '贷方发生额', value: FMS_FORMULA_RULE.CREDIT_AMOUNT },
  { label: '损益发生额', value: FMS_FORMULA_RULE.PROFIT_LOSS_AMOUNT }
] as const

/** 首页指标颜色 */
export const FMS_HOME_METRIC_COLORS = ['#4e80ee', '#f6bd16', '#5ad8a6', '#e8684a', '#9270ca']
