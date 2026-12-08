import request from '@/config/axios'

/** CRM 产品分页 Request VO */
export interface CrmProductPageReqVO extends PageParam {
  name?: string // 产品名称
  status?: number // 状态
}

/** CRM 产品创建/修改 Request VO */
export interface CrmProductSaveReqVO {
  id?: number // 产品编号
  name: string // 产品名称
  no: string // 产品编码
  unit?: number // 单位
  price: number // 价格
  status: number // 状态
  categoryId: number // 产品分类编号
  description?: string // 产品描述
  ownerUserId: number // 负责人的用户编号
}

/** CRM 产品 Response VO */
export interface CrmProductRespVO {
  id: number // 产品编号
  name: string // 产品名称
  no: string // 产品编码
  unit?: number // 单位
  price: number // 价格，单位：分
  status: number // 状态
  categoryId: number // 产品分类编号
  categoryName: string // 产品分类名字
  description?: string // 产品描述
  ownerUserId: number // 负责人的用户编号
  ownerUserName: string // 负责人的用户昵称
  creator: string // 创建人编号
  creatorName: string // 创建人名字
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** 查询产品列表 */
export const getProductPage = async (params: CrmProductPageReqVO) => {
  return await request.get<PageResult<CrmProductRespVO[]>>({ url: `/crm/product/page`, params })
}

/** 获得产品精简列表 */
export const getProductSimpleList = async () => {
  return await request.get<CrmProductRespVO[]>({ url: `/crm/product/simple-list` })
}

/** 查询产品详情 */
export const getProduct = async (id: number) => {
  return await request.get<CrmProductRespVO>({ url: `/crm/product/get?id=` + id })
}

/** 新增产品 */
export const createProduct = async (data: CrmProductSaveReqVO) => {
  return await request.post<number>({ url: `/crm/product/create`, data })
}

/** 修改产品 */
export const updateProduct = async (data: CrmProductSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/product/update`, data })
}

/** 删除产品 */
export const deleteProduct = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/product/delete?id=` + id })
}

/** 导出产品 Excel */
export const exportProduct = async (params: CrmProductPageReqVO) => {
  return await request.download<Blob>({ url: `/crm/product/export-excel`, params })
}
