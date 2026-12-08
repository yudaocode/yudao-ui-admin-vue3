import request from '@/config/axios'

/** FMS 凭证模板分录辅助核算项目 VO（后端 FmsVoucherTemplateEntryVO.AuxiliaryItem） */
export interface FmsVoucherTemplateEntryAuxiliaryItemVO {
  type?: number // 辅助核算类型
  typeId: number // 辅助核算类别编号
  itemId: number // 辅助核算项目编号
  name?: string // 辅助核算项目名称
}

/** FMS 凭证模板分录 VO */
export interface FmsVoucherTemplateEntryVO {
  digest: string // 摘要内容
  subjectId: number // 科目编号
  quantity?: number // 数量
  unitPrice?: number // 单价
  debitAmount?: number // 借方金额
  creditAmount?: number // 贷方金额
  auxiliaries?: FmsVoucherTemplateEntryAuxiliaryItemVO[] // 辅助核算项目数组
}

/** FMS 凭证模板保存 Request VO */
export interface FmsVoucherTemplateSaveReqVO {
  id?: number // 模板编号
  accountSetId: number // 账套编号
  name: string // 模板名称
  categoryId: number // 分类编号
  entries: FmsVoucherTemplateEntryVO[] // 凭证模板分录数组
}

/** FMS 凭证模板 Response VO */
export interface FmsVoucherTemplateRespVO {
  id: number // 模板编号
  accountSetId: number // 账套编号
  name: string // 模板名称
  categoryId: number // 分类编号
  categoryName: string // 分类名称
  entries: FmsVoucherTemplateEntryVO[] // 凭证模板分录数组
}

/** 查询凭证模板列表 */
export const getVoucherTemplateList = async (accountSetId: number) => {
  return await request.get<FmsVoucherTemplateRespVO[]>({
    url: '/fms/config/voucher-template/list',
    params: { accountSetId }
  })
}

/** 查询凭证模板精简列表 */
export const getVoucherTemplateSimpleList = async (accountSetId: number) => {
  return await request.get<FmsVoucherTemplateRespVO[]>({
    url: '/fms/config/voucher-template/simple-list',
    params: { accountSetId }
  })
}

/** 新增凭证模板 */
export const createVoucherTemplate = async (data: FmsVoucherTemplateSaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/voucher-template/create', data })
}

/** 修改凭证模板 */
export const updateVoucherTemplate = async (data: FmsVoucherTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/voucher-template/update', data })
}

/** 删除凭证模板 */
export const deleteVoucherTemplate = async (accountSetId: number, id: number) => {
  return await request.delete<boolean>({
    url: '/fms/config/voucher-template/delete',
    params: { accountSetId, id }
  })
}
