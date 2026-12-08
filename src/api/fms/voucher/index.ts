import request from '@/config/axios'

/** FMS 凭证分录辅助核算项目 Response VO */
export interface FmsVoucherEntryAuxiliaryItemRespVO {
  type: number // 辅助核算类型
  typeId: number // 辅助核算类别编号
  itemId: number // 辅助核算项目编号
  name: string // 辅助核算项目名称
}

/** FMS 凭证分录 Response VO */
export interface FmsVoucherEntryRespVO {
  id: number // 分录编号
  digest: string // 摘要内容
  subjectId: number // 科目编号
  subjectCode: string // 科目编码
  subjectName: string // 科目名称
  quantity?: number // 数量
  unitPrice?: number // 单价
  debitAmount: number // 借方金额
  creditAmount: number // 贷方金额
  sort: number // 显示顺序
  assistCombinationId?: number // 辅助核算组合编号
  auxiliaries: FmsVoucherEntryAuxiliaryItemRespVO[] // 辅助核算项目数组
}

/** FMS 凭证 Response VO */
export interface FmsVoucherRespVO {
  id: number // 凭证编号
  accountSetId: number // 账套编号
  voucherWordId: number // 凭证字编号
  voucherWordName: string // 凭证字
  voucherNumber: number // 凭证号
  voucherTime: number // 凭证日期
  attachmentUrls: string[] // 附件地址数组
  attachmentCount: number // 附件数
  debitAmount: number // 借方金额
  creditAmount: number // 贷方金额
  total: number // 合计金额
  status: number // 审核状态
  closingGenerated: boolean // 是否为结账生成凭证
  creatorUserId?: number // 制单人后台用户编号
  creatorUserName?: string // 制单人名称
  reviewerUserId?: number // 审核人后台用户编号
  reviewerUserName?: string // 审核人名称
  createTime: Date // 创建时间
  entries: FmsVoucherEntryRespVO[] // 凭证分录数组
}

/** FMS 凭证分录辅助核算项目 Request VO */
export interface FmsVoucherEntryAuxiliaryItemSaveReqVO {
  typeId: number // 辅助核算类别编号
  itemId: number // 辅助核算项目编号
}

/** FMS 凭证分录保存 Request VO */
export interface FmsVoucherEntrySaveReqVO {
  id?: number // 凭证分录编号
  digest: string // 摘要内容
  subjectId: number // 科目编号
  quantity?: number // 数量
  unitPrice?: number // 单价
  debitAmount?: number // 借方金额
  creditAmount?: number // 贷方金额
  auxiliaries?: FmsVoucherEntryAuxiliaryItemSaveReqVO[] // 辅助核算项目数组
}

/** FMS 凭证保存 Request VO */
export interface FmsVoucherSaveReqVO {
  id?: number // 凭证编号
  accountSetId: number // 账套编号
  voucherWordId: number // 凭证字编号
  voucherNumber: number // 凭证号
  voucherTime: number // 凭证日期
  attachmentCount: number // 附单据张数
  entries: FmsVoucherEntrySaveReqVO[] // 凭证分录数组
}

/** FMS 凭证科目余额 Response VO */
export interface FmsVoucherSubjectBalanceRespVO {
  subjectId: number // 科目编号
  balanceDirection?: string // 余额方向
  balance: number // 余额
}

/** FMS 凭证附件更新 Request VO */
export interface FmsVoucherAttachmentUpdateReqVO {
  id: number // 凭证编号
  accountSetId: number // 账套编号
  attachmentUrls?: string[] // 附件地址数组
}

/** FMS 凭证分页 Request VO */
export interface FmsVoucherPageReqVO extends PageParam {
  accountSetId: number // 账套编号
  ids?: number[] // 凭证编号数组
  voucherTime?: string[] // 凭证日期范围
  voucherWordId?: number // 凭证字编号
  voucherNumber?: number // 凭证号
  digest?: string // 摘要关键词
  subjectId?: number // 科目编号
  minAmount?: number // 最小金额
  maxAmount?: number // 最大金额
  creatorUserId?: number // 制单人后台用户编号
  status?: number // 审核状态，参见 FmsVoucherStatusEnum 枚举
}

/** FMS 凭证整理 Request VO */
export interface FmsVoucherTidyReqVO {
  accountSetId: number // 账套编号
  month: string // 整理月份
  voucherWordId?: number // 凭证字编号，为空时整理全部凭证字
  startNumber: number // 起始编号
  type: number // 整理方式，参见 FmsVoucherTidyTypeEnum 枚举
}

/** FMS 凭证移动 Request VO */
export interface FmsVoucherMoveReqVO {
  accountSetId: number // 账套编号
  month: string // 凭证月份
  voucherWordId: number // 凭证字编号
  sourceNumber: number // 原凭证号
  targetNumber: number // 移动到的凭证号
}

/** FMS 凭证导入结果 Response VO */
export interface FmsVoucherImportRespVO {
  totalRowCount: number // 总分录数
  successRowCount: number // 成功分录数
  failureRowCount: number // 失败分录数
  totalVoucherCount: number // 总凭证数
  successVoucherCount: number // 成功凭证数
  failureVoucherCount: number // 失败凭证数
  errorFileUrl?: string // 错误数据文件地址
}

/** 查询凭证分页 */
export const getVoucherPage = async (params: FmsVoucherPageReqVO) => {
  return await request.get<PageResult<FmsVoucherRespVO[]>>({ url: '/fms/voucher/page', params })
}

/** 查询待打印凭证列表 */
export const getVoucherPrintList = async (params: FmsVoucherPageReqVO) => {
  return await request.get<FmsVoucherRespVO[]>({ url: '/fms/voucher/print-list', params })
}

/** 导出凭证 Excel */
export const exportVoucher = async (params: FmsVoucherPageReqVO) => {
  return await request.download<Blob>({ url: '/fms/voucher/export-excel', params })
}

/** 下载凭证导入模板 */
export const getVoucherImportTemplate = async (accountSetId: number) => {
  return await request.download<Blob>({
    url: '/fms/voucher/get-import-template',
    params: { accountSetId }
  })
}

/** 导入凭证 */
export const importVoucher = async (accountSetId: number, file: File) => {
  const data = new FormData()
  data.append('accountSetId', String(accountSetId))
  data.append('file', file)
  return await request.post<FmsVoucherImportRespVO>({
    url: '/fms/voucher/import',
    data,
    headersType: 'multipart/form-data'
  })
}

/** 查询凭证详情 */
export const getVoucher = async (accountSetId: number, id: number) => {
  return await request.get<FmsVoucherRespVO>({
    url: '/fms/voucher/get',
    params: { accountSetId, id }
  })
}

/** 查询凭证科目余额列表 */
export const getVoucherSubjectBalanceList = async (accountSetId: number, month: string) => {
  return await request.get<FmsVoucherSubjectBalanceRespVO[]>({
    url: '/fms/voucher/subject-balance-list',
    params: { accountSetId, month }
  })
}

/** 查询凭证辅助核算组合余额 */
export const getVoucherAuxiliaryBalance = async (
  accountSetId: number,
  month: string,
  subjectId: number,
  auxiliaryItemIds: number[]
) => {
  return await request.get<FmsVoucherSubjectBalanceRespVO>({
    url: '/fms/voucher/auxiliary-balance',
    params: { accountSetId, month, subjectId, auxiliaryItemIds: auxiliaryItemIds.join(',') }
  })
}

/** 查询下一凭证号 */
export const getNextVoucherNumber = async (
  accountSetId: number,
  voucherWordId: number,
  voucherTime: string
) => {
  return await request.get<number>({
    url: '/fms/voucher/next-number',
    params: { accountSetId, voucherWordId, voucherTime }
  })
}

/** 新增凭证 */
export const createVoucher = async (data: FmsVoucherSaveReqVO) => {
  return await request.post<number>({ url: '/fms/voucher/create', data })
}

/** 修改凭证 */
export const updateVoucher = async (data: FmsVoucherSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/voucher/update', data })
}

/** 修改凭证附件 */
export const updateVoucherAttachments = async (data: FmsVoucherAttachmentUpdateReqVO) => {
  return await request.put<boolean>({ url: '/fms/voucher/update-attachments', data })
}

/** 批量删除凭证 */
export const deleteVoucherList = async (accountSetId: number, ids: number[]) => {
  return await request.delete<boolean>({
    url: '/fms/voucher/delete-list',
    params: { accountSetId, ids: ids.join(',') }
  })
}

/** 审核或反审核凭证 */
export const updateVoucherReviewStatus = async (
  accountSetId: number,
  ids: number[],
  status: number
) => {
  return await request.put<boolean>({
    url: '/fms/voucher/update-review-status',
    data: { accountSetId, ids, status }
  })
}

/** 整理凭证 */
export const tidyVoucher = async (data: FmsVoucherTidyReqVO) => {
  return await request.put<boolean>({ url: '/fms/voucher/tidy', data })
}

/** 移动凭证 */
export const moveVoucher = async (data: FmsVoucherMoveReqVO) => {
  return await request.put<boolean>({ url: '/fms/voucher/move', data })
}
