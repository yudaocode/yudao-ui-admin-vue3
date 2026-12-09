import type { WmsItemSkuRespVO } from '@/api/wms/md/item/sku'
import request from '@/config/axios'

/** WMS 商品分页 Request VO */
export interface WmsItemPageReqVO extends PageParam {
  code?: string // 商品编码
  name?: string // 商品名称
  categoryId?: number // 商品分类编号
  brandId?: number // 商品品牌编号
  createTime?: string[] // 创建时间
}

/** WMS 商品列表 Request VO */
export interface WmsItemListReqVO {
  code?: string // 商品编码
  name?: string // 商品名称
  categoryId?: number // 商品分类编号
  brandId?: number // 商品品牌编号
  createTime?: string[] // 创建时间
}

/** WMS 商品创建/更新 Request VO */
export interface WmsItemSaveReqVO {
  id?: number // 编号
  code: string // 商品编码
  name: string // 商品名称
  categoryId: number // 商品分类编号
  unit?: string // 单位
  brandId?: number // 商品品牌编号
  remark?: string // 备注
  skus: WmsItemSkuSaveReqVO[] // 规格列表
}

/** WMS 商品 SKU 创建/更新 Request VO */
export interface WmsItemSkuSaveReqVO {
  id?: number // 编号
  name: string // 规格名称
  itemId?: number // 商品编号
  barCode?: string // 条码
  code?: string // 规格编号
  length?: number // 长，单位 cm
  width?: number // 宽，单位 cm
  height?: number // 高，单位 cm
  grossWeight?: number // 毛重，单位 kg
  netWeight?: number // 净重，单位 kg
  costPrice?: number // 成本价，单位元
  sellingPrice?: number // 销售价，单位元
}

/** WMS 商品 Response VO */
export interface WmsItemRespVO {
  id: number // 编号
  code?: string // 商品编码
  name: string // 商品名称
  categoryId: number // 商品分类编号
  categoryName?: string // 商品分类名称
  unit?: string // 单位
  brandId?: number // 商品品牌编号
  brandName?: string // 商品品牌名称
  remark?: string // 备注
  skus?: WmsItemSkuRespVO[] // 规格列表
  createTime: Date // 创建时间
}

/** 查询商品分页 */
export const getItemPage = async (params: WmsItemPageReqVO) => {
  return await request.get<PageResult<WmsItemRespVO[]>>({ url: '/wms/item/page', params })
}

/** 查询商品精简列表 */
export const getSimpleItemList = async (params?: WmsItemListReqVO) => {
  return await request.get<WmsItemRespVO[]>({ url: '/wms/item/simple-list', params })
}

/** 查询商品 */
export const getItem = async (id: number) => {
  return await request.get<WmsItemRespVO>({ url: '/wms/item/get?id=' + id })
}

/** 新增商品 */
export const createItem = async (data: WmsItemSaveReqVO) => {
  return await request.post<number>({ url: '/wms/item/create', data })
}

/** 更新商品 */
export const updateItem = async (data: WmsItemSaveReqVO) => {
  return await request.put<boolean>({ url: '/wms/item/update', data })
}

/** 删除商品 */
export const deleteItem = async (id: number) => {
  return await request.delete<boolean>({ url: '/wms/item/delete?id=' + id })
}

/** 导出商品 Excel */
export const exportItem = async (params: WmsItemPageReqVO) => {
  return await request.download({ url: '/wms/item/export-excel', params })
}
