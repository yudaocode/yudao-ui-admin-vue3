import request from '@/config/axios'
import type { FmsClosingQueryReqVO } from '@/api/fms/closing/period'

/** FMS 结账方案科目规则 Response VO */
export interface FmsClosingSchemeSubjectRuleRespVO {
  subjectId?: number // 科目编号
  subjectCode?: string // 科目编码快照
  digest: string // 摘要
  direction: number // 借贷方向
  amountRatio: number // 金额比例
}

/** FMS 结账方案 Response VO */
export interface FmsClosingSchemeRespVO {
  id: number // 方案编号
  accountSetId: number // 账套编号
  name: string // 方案名称
  periodEnd?: boolean // 是否期末结转
  subjectId?: number // 来源科目编号
  formulaRule?: number // 取数规则
  timeType?: number // 取数时间类型
  voucherWordId?: number // 凭证字编号
  digest?: string // 凭证摘要
  voucherType?: number // 结转凭证类型
  priorYearAdjustmentSubjectId?: number // 以前年度损益调整科目编号
  adjustmentClosingSubjectId?: number // 以前年度损益调整结转科目编号
  otherClosingSubjectId?: number // 其他损益结转科目编号
  reverseBalance?: boolean // 是否按余额反向结转
  closingDay?: number // 结转日期
  type: number // 类型
  subjects: FmsClosingSchemeSubjectRuleRespVO[] // 结转科目规则数组
  balance: number // 待结转金额
  voucherIds: number[] // 当前期间已生成凭证编号数组
}

/** FMS 结账方案科目规则 Request VO */
export interface FmsClosingSchemeSubjectRuleSaveReqVO {
  subjectId: number // 科目编号
  digest: string // 摘要
  direction: number // 借贷方向，参见 FmsDebitCreditDirectionEnum 枚举
  amountRatio: number // 金额比例
}

/** FMS 结账方案保存 Request VO */
export interface FmsClosingSchemeSaveReqVO {
  id?: number // 方案编号
  accountSetId: number // 账套编号
  name: string // 方案名称
  periodEnd: boolean // 是否期末结转
  subjectId: number // 来源科目编号
  formulaRule: number // 取数规则，参见 FmsFormulaRuleEnum 枚举
  timeType: number // 取数时间类型，参见 FmsClosingTimeTypeEnum 枚举
  voucherWordId: number // 凭证字编号
  subjects: FmsClosingSchemeSubjectRuleSaveReqVO[] // 结转科目规则数组
}

/** FMS 结转损益设置保存 Request VO */
export interface FmsProfitLossSettingsSaveReqVO {
  accountSetId: number // 账套编号
  voucherWordId: number // 凭证字编号
  digest: string // 凭证摘要
  voucherType: number // 结转凭证类型，参见 FmsClosingVoucherTypeEnum 枚举
  priorYearAdjustmentSubjectId: number // 以前年度损益调整科目编号
  adjustmentClosingSubjectId: number // 以前年度损益调整结转科目编号
  otherClosingSubjectId: number // 其他损益结转科目编号
  reverseBalance: boolean // 是否按余额反向结转
  closingDay: number // 结转日期
}

/** FMS 专用结转科目规则 Request VO */
export interface FmsSpecialClosingSettingsSubjectRuleSaveReqVO {
  subjectId: number // 科目编号
  digest: string // 摘要
  direction: number // 借贷方向，参见 FmsDebitCreditDirectionEnum 枚举
  amountRatio: number // 金额比例
}

/** FMS 专用结转设置保存 Request VO */
export interface FmsSpecialClosingSettingsSaveReqVO {
  id: number // 方案编号
  accountSetId: number // 账套编号
  voucherWordId: number // 凭证字编号
  subjects: FmsSpecialClosingSettingsSubjectRuleSaveReqVO[] // 结转科目规则数组
}

/** 查询结账方案列表 */
export const getClosingSchemeList = async (params: FmsClosingQueryReqVO) => {
  return await request.get<FmsClosingSchemeRespVO[]>({ url: '/fms/closing/scheme/list', params })
}

/** 新增结账方案 */
export const createClosingScheme = async (data: FmsClosingSchemeSaveReqVO) => {
  return await request.post<number>({ url: '/fms/closing/scheme/create', data })
}

/** 修改结账方案 */
export const updateClosingScheme = async (data: FmsClosingSchemeSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/closing/scheme/update', data })
}

/** 保存结转损益设置 */
export const saveProfitLossSettings = async (data: FmsProfitLossSettingsSaveReqVO) => {
  return await request.put<number>({ url: '/fms/closing/scheme/update-profit-loss-settings', data })
}

/** 保存专用结转设置 */
export const updateSpecialClosingSettings = async (data: FmsSpecialClosingSettingsSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/closing/scheme/update-special-settings', data })
}

/** 删除结账方案 */
export const deleteClosingScheme = async (accountSetId: number, id: number) => {
  return await request.delete<boolean>({
    url: '/fms/closing/scheme/delete',
    params: { accountSetId, id }
  })
}
