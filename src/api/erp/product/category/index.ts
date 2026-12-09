import request from '@/config/axios'

/** ERP 产品分类列表 Request VO */
export interface ErpProductCategoryListReqVO {
  name?: string // 分类名称
  status?: number // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 产品分类 Response VO */
export interface ErpProductCategoryRespVO {
  id: number // 分类编号
  parentId: number // 父分类编号
  name: string // 分类名称
  code: string // 分类编码
  sort?: number // 分类排序
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** ERP 产品分类新增/修改 Request VO */
export interface ErpProductCategorySaveReqVO {
  id?: number // 分类编号
  parentId: number // 父分类编号
  name: string // 分类名称
  code: string // 分类编码
  sort: number // 分类排序
  status: number // 开启状态，参见 CommonStatusEnum 枚举
}

/** 查询产品分类列表 */
export const getProductCategoryList = async (params?: ErpProductCategoryListReqVO) => {
  return await request.get<ErpProductCategoryRespVO[]>({ url: `/erp/product-category/list`, params })
}

/** 查询产品分类精简列表 */
export const getProductCategorySimpleList = async () => {
  return await request.get<ErpProductCategoryRespVO[]>({ url: `/erp/product-category/simple-list` })
}

/** 查询产品分类 */
export const getProductCategory = async (id: number) => {
  return await request.get<ErpProductCategoryRespVO>({ url: `/erp/product-category/get?id=` + id })
}

/** 新增产品分类 */
export const createProductCategory = async (data: ErpProductCategorySaveReqVO) => {
  return await request.post<number>({ url: `/erp/product-category/create`, data })
}

/** 更新产品分类 */
export const updateProductCategory = async (data: ErpProductCategorySaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/product-category/update`, data })
}

/** 删除产品分类 */
export const deleteProductCategory = async (id: number) => {
  return await request.delete<boolean>({ url: `/erp/product-category/delete?id=` + id })
}

/** 导出产品分类 Excel */
export const exportProductCategory = async (params: ErpProductCategoryListReqVO) => {
  return await request.download<Blob>({ url: `/erp/product-category/export-excel`, params })
}
