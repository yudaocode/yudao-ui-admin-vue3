import request from '@/config/axios'

/** WMS 商品分类列表 Request VO */
export interface WmsItemCategoryListReqVO {
  parentId?: number // 父级编号
  code?: string // 分类编号
  name?: string // 分类名称
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** WMS 商品分类新增/修改 Request VO */
export interface WmsItemCategorySaveReqVO {
  id?: number // 编号
  parentId: number // 父级编号
  code: string // 分类编号
  name: string // 分类名称
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** WMS 商品分类 Response VO */
export interface WmsItemCategoryRespVO {
  id: number // 编号
  parentId: number // 父级编号
  code: string // 分类编号
  name: string // 分类名称
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询商品分类列表 */
export const getItemCategoryList = async (params?: WmsItemCategoryListReqVO) => {
  return await request.get<WmsItemCategoryRespVO[]>({ url: '/wms/item-category/list', params })
}

/** 查询商品分类精简列表 */
export const getSimpleItemCategoryList = async () => {
  return await request.get<WmsItemCategoryRespVO[]>({ url: '/wms/item-category/simple-list' })
}

/** 查询商品分类 */
export const getItemCategory = async (id: number) => {
  return await request.get<WmsItemCategoryRespVO>({ url: '/wms/item-category/get?id=' + id })
}

/** 新增商品分类 */
export const createItemCategory = async (data: WmsItemCategorySaveReqVO) => {
  return await request.post<number>({ url: '/wms/item-category/create', data })
}

/** 更新商品分类 */
export const updateItemCategory = async (data: WmsItemCategorySaveReqVO) => {
  return await request.put<boolean>({ url: '/wms/item-category/update', data })
}

/** 删除商品分类 */
export const deleteItemCategory = async (id: number) => {
  return await request.delete<boolean>({ url: '/wms/item-category/delete?id=' + id })
}
