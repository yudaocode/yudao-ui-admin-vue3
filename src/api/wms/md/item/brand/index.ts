import request from '@/config/axios'

/** WMS 商品品牌分页 Request VO */
export interface WmsItemBrandPageReqVO extends PageParam {
  code?: string // 品牌编号
  name?: string // 品牌名称
}

/** WMS 商品品牌新增/修改 Request VO */
export interface WmsItemBrandSaveReqVO {
  id?: number // 编号
  code: string // 品牌编号
  name: string // 品牌名称
}

/** WMS 商品品牌 Response VO */
export interface WmsItemBrandRespVO {
  id: number // 编号
  code: string // 品牌编号
  name: string // 品牌名称
  createTime: Date // 创建时间
}

/** 查询商品品牌分页 */
export const getItemBrandPage = async (params: WmsItemBrandPageReqVO) => {
  return await request.get<PageResult<WmsItemBrandRespVO[]>>({ url: '/wms/item-brand/page', params })
}

/** 查询商品品牌精简列表 */
export const getSimpleItemBrandList = async () => {
  return await request.get<WmsItemBrandRespVO[]>({ url: '/wms/item-brand/simple-list' })
}

/** 查询商品品牌 */
export const getItemBrand = async (id: number) => {
  return await request.get<WmsItemBrandRespVO>({ url: '/wms/item-brand/get?id=' + id })
}

/** 新增商品品牌 */
export const createItemBrand = async (data: WmsItemBrandSaveReqVO) => {
  return await request.post<number>({ url: '/wms/item-brand/create', data })
}

/** 更新商品品牌 */
export const updateItemBrand = async (data: WmsItemBrandSaveReqVO) => {
  return await request.put<boolean>({ url: '/wms/item-brand/update', data })
}

/** 删除商品品牌 */
export const deleteItemBrand = async (id: number) => {
  return await request.delete<boolean>({ url: '/wms/item-brand/delete?id=' + id })
}

/** 导出商品品牌 Excel */
export const exportItemBrand = async (params: WmsItemBrandPageReqVO) => {
  return await request.download({ url: '/wms/item-brand/export-excel', params })
}
