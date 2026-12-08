import request from '@/config/axios'

/** FMS 生成结转损益凭证 Request VO */
export interface FmsProfitLossGenerateReqVO {
  accountSetId: number // 账套编号
  month: string // 会计期间
}

/** FMS 结账方案生成凭证 Request VO */
export interface FmsClosingSchemeGenerateReqVO {
  accountSetId: number // 账套编号
  id: number // 方案编号
  month: string // 会计期间
}

/** FMS 批量生成结转凭证 Request VO */
export interface FmsClosingVoucherGenerateReqVO {
  accountSetId: number // 账套编号
  ids: number[] // 方案编号数组
  month: string // 会计期间
}

/** 生成结转损益凭证 */
export const generateProfitLossVoucher = async (data: FmsProfitLossGenerateReqVO) => {
  return await request.post<number>({ url: '/fms/closing/voucher/generate-profit-loss', data })
}

/** 生成结账方案凭证 */
export const generateClosingSchemeVoucher = async (data: FmsClosingSchemeGenerateReqVO) => {
  return await request.post<number>({ url: '/fms/closing/voucher/generate-scheme', data })
}

/** 批量生成结转凭证 */
export const generateClosingVoucherList = async (data: FmsClosingVoucherGenerateReqVO) => {
  return await request.post<number[]>({ url: '/fms/closing/voucher/generate-list', data })
}
