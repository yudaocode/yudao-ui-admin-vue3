import request from '@/config/axios'

/** 商品品牌创建 Request VO */
export interface ProductBrandCreateReqVO {
  name: string // 品牌名称
  picUrl: string // 品牌图片
  sort: number // 品牌排序
  description?: string // 品牌描述
  status: number // 状态
}

/** 商品品牌更新 Request VO */
export interface ProductBrandUpdateReqVO {
  name: string // 品牌名称
  picUrl: string // 品牌图片
  sort: number // 品牌排序
  description?: string // 品牌描述
  status: number // 状态
  id: number // 品牌编号
}

/** 品牌 Response VO */
export interface ProductBrandRespVO {
  name: string // 品牌名称
  picUrl: string // 品牌图片
  sort: number // 品牌排序
  description?: string // 品牌描述
  status: number // 状态
  id: number // 品牌编号
  createTime: Date // 创建时间
}

/** 商品品牌分页 Request VO */
export interface ProductBrandPageReqVO extends PageParam {
  name?: string // 品牌名称
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** 品牌精简信息 Response VO */
export interface ProductBrandSimpleRespVO {
  id: number // 品牌编号
  name: string // 品牌名称
}

/** 创建品牌 */
export const createBrand = async (data: ProductBrandCreateReqVO) => {
  return await request.post<number>({ url: '/product/brand/create', data })
}

/** 更新品牌 */
export const updateBrand = async (data: ProductBrandUpdateReqVO) => {
  return await request.put<boolean>({ url: '/product/brand/update', data })
}

/** 删除品牌 */
export const deleteBrand = async (id: number) => {
  return await request.delete<boolean>({ url: '/product/brand/delete?id=' + id })
}

/** 获得品牌 */
export const getBrand = async (id: number) => {
  return await request.get<ProductBrandRespVO>({ url: '/product/brand/get?id=' + id })
}

/** 获得品牌分页 */
export const getBrandPage = async (params: ProductBrandPageReqVO) => {
  return await request.get<PageResult<ProductBrandRespVO[]>>({ url: '/product/brand/page', params })
}

/** 获取品牌精简信息列表 */
export const getSimpleBrandList = async () => {
  return await request.get<ProductBrandSimpleRespVO[]>({ url: '/product/brand/list-all-simple' })
}
