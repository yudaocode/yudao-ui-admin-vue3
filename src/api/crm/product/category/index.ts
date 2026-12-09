import request from '@/config/axios'

/** 产品分类新增/修改 Request VO */
export interface CrmProductCategoryCreateReqVO {
  id?: number // 分类编号
  name: string // 分类名称
  parentId: number // 父级编号
}

/** 产品分类列表 Request VO */
export interface CrmProductCategoryListReqVO {
  name?: string // 名称
  parentId?: number // 父级 id
  createTime?: string // 创建时间
}

/** 产品分类 Response VO */
export interface CrmProductCategoryRespVO {
  id: number // 分类编号
  name: string // 分类名称
  parentId: number // 父级编号
  createTime: Date // 创建时间
}

/** 查询产品分类 */
export const getProductCategory = async (id: number) => {
  return await request.get<CrmProductCategoryRespVO>({
    url: `/crm/product-category/get?id=` + id
  })
}

/** 新增产品分类 */
export const createProductCategory = async (data: CrmProductCategoryCreateReqVO) => {
  return await request.post<number>({ url: `/crm/product-category/create`, data })
}

/** 更新产品分类 */
export const updateProductCategory = async (data: CrmProductCategoryCreateReqVO) => {
  return await request.put<boolean>({ url: `/crm/product-category/update`, data })
}

/** 删除产品分类 */
export const deleteProductCategory = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/product-category/delete?id=` + id })
}

/** 查询产品分类列表 */
export const getProductCategoryList = async (params?: CrmProductCategoryListReqVO) => {
  return await request.get<CrmProductCategoryRespVO[]>({
    url: `/crm/product-category/list`,
    params
  })
}
