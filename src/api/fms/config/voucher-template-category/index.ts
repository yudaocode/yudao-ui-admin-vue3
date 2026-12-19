import request from '@/config/axios'

/** FMS 凭证模板分类新增/修改 Request VO */
export interface FmsVoucherTemplateCategorySaveReqVO {
  id?: number // 分类编号
  accountSetId: number // 账套编号
  name: string // 分类名称
}

/** FMS 凭证模板分类 Response VO */
export interface FmsVoucherTemplateCategoryRespVO {
  id: number // 分类编号
  accountSetId: number // 账套编号
  name: string // 分类名称
}

/** 查询凭证模板分类列表 */
export const getVoucherTemplateCategoryList = async (accountSetId: number) => {
  return await request.get<FmsVoucherTemplateCategoryRespVO[]>({
    url: '/fms/config/voucher-template-category/list',
    params: { accountSetId }
  })
}

/** 查询凭证模板分类精简列表 */
export const getSimpleVoucherTemplateCategoryList = async (accountSetId: number) => {
  return await request.get<FmsVoucherTemplateCategoryRespVO[]>({
    url: '/fms/config/voucher-template-category/simple-list',
    params: { accountSetId }
  })
}

/** 新增凭证模板分类 */
export const createVoucherTemplateCategory = async (data: FmsVoucherTemplateCategorySaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/voucher-template-category/create', data })
}

/** 更新凭证模板分类 */
export const updateVoucherTemplateCategory = async (data: FmsVoucherTemplateCategorySaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/voucher-template-category/update', data })
}

/** 删除凭证模板分类 */
export const deleteVoucherTemplateCategory = async (accountSetId: number, id: number) => {
  return await request.delete<boolean>({
    url: '/fms/config/voucher-template-category/delete',
    params: { accountSetId, id }
  })
}
