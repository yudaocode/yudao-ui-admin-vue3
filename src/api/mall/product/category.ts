import request from '@/config/axios'

/** 商品分类新增/更新 Request VO */
export interface ProductCategorySaveReqVO {
  id?: number // 分类编号
  parentId: number // 父分类编号
  name: string // 分类名称
  picUrl: string // 移动端分类图
  sort?: number // 分类排序
  status: number // 开启状态
  description?: string // 分类描述
}

/** 商品分类 Response VO */
export interface ProductCategoryRespVO {
  id: number // 分类编号
  parentId: number // 父分类编号
  name: string // 分类名称
  picUrl: string // 移动端分类图
  sort: number // 分类排序
  status: number // 开启状态
  description?: string // 分类描述
  createTime: Date // 创建时间
}

/** 商品分类列表查询 Request VO */
export interface ProductCategoryListReqVO {
  name?: string // 分类名称
  status?: number // 开启状态
  parentId?: number // 父分类编号
  parentIds?: number[] // 父分类编号数组
}

/** 创建商品分类 */
export const createCategory = async (data: ProductCategorySaveReqVO) => {
  return await request.post<number>({ url: '/product/category/create', data })
}

/** 更新商品分类 */
export const updateCategory = async (data: ProductCategorySaveReqVO) => {
  return await request.put<boolean>({ url: '/product/category/update', data })
}

/** 删除商品分类 */
export const deleteCategory = async (id: number) => {
  return await request.delete<boolean>({ url: '/product/category/delete?id=' + id })
}

/** 获得商品分类 */
export const getCategory = async (id: number) => {
  return await request.get<ProductCategoryRespVO>({ url: '/product/category/get?id=' + id })
}

/** 获得商品分类列表 */
export const getCategoryList = async (params: ProductCategoryListReqVO) => {
  return await request.get<ProductCategoryRespVO[]>({ url: '/product/category/list', params })
}
