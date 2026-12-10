import request from '@/config/axios'

/** IoT 产品分类分页 Request VO */
export interface IotProductCategoryPageReqVO extends PageParam {
  name?: string // 分类名字
  createTime?: string[] // 创建时间
}

/** IoT 产品分类新增/修改 Request VO */
export interface IotProductCategorySaveReqVO {
  id?: number // 分类 ID
  name: string // 分类名字
  sort?: number // 分类排序
  status: number // 分类状态，参见 CommonStatusEnum 枚举
  description?: string // 分类描述
}

/** IoT 产品分类 Response VO */
export interface IotProductCategoryRespVO {
  id: number // 分类 ID
  name: string // 分类名字
  sort?: number // 分类排序
  status: number // 分类状态，参见 CommonStatusEnum 枚举
  description?: string // 分类描述
  createTime: Date // 创建时间
}

/** 查询产品分类分页 */
export const getProductCategoryPage = async (params: IotProductCategoryPageReqVO) => {
  return await request.get<PageResult<IotProductCategoryRespVO[]>>({
    url: `/iot/product-category/page`,
    params
  })
}

/** 查询产品分类 */
export const getProductCategory = async (id: number) => {
  return await request.get<IotProductCategoryRespVO>({ url: `/iot/product-category/get?id=` + id })
}

/** 新增产品分类 */
export const createProductCategory = async (data: IotProductCategorySaveReqVO) => {
  return await request.post<number>({ url: `/iot/product-category/create`, data })
}

/** 更新产品分类 */
export const updateProductCategory = async (data: IotProductCategorySaveReqVO) => {
  return await request.put<boolean>({ url: `/iot/product-category/update`, data })
}

/** 删除产品分类 */
export const deleteProductCategory = async (id: number) => {
  return await request.delete<boolean>({ url: `/iot/product-category/delete?id=` + id })
}

/** 查询产品分类精简列表 */
export const getSimpleProductCategoryList = () => {
  return request.get<IotProductCategoryRespVO[]>({
    url: '/iot/product-category/simple-list'
  })
}
