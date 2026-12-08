import request from '@/config/axios'

/** WMS 商品 SKU 分页 Request VO */
export interface WmsItemSkuPageReqVO extends PageParam {
  itemCode?: string // 商品编号
  itemName?: string // 商品名称
  categoryId?: number // 商品分类编号
  brandId?: number // 商品品牌编号
  code?: string // 规格编号
  name?: string // 规格名称
  barCode?: string // 条码
}

/** WMS 商品 SKU Response VO */
export interface WmsItemSkuRespVO {
  id: number // 编号
  name: string // 规格名称
  itemId: number // 商品编号
  itemCode?: string // 商品编码
  itemName?: string // 商品名称
  categoryId?: number // 商品分类编号
  categoryName?: string // 商品分类名称
  unit?: string // 单位
  brandId?: number // 商品品牌编号
  brandName?: string // 商品品牌名称
  barCode?: string // 条码
  code?: string // 规格编号
  length?: number // 长，单位 cm
  width?: number // 宽，单位 cm
  height?: number // 高，单位 cm
  grossWeight?: number // 毛重，单位 kg
  netWeight?: number // 净重，单位 kg
  costPrice?: number // 成本价，单位元
  sellingPrice?: number // 销售价，单位元
  createTime: Date // 创建时间
}

/** 按 SKU 维度分页（支持商品 / 品牌 / 分类多表联查筛选） */
export const getItemSkuPage = async (params: WmsItemSkuPageReqVO) => {
  return await request.get<PageResult<WmsItemSkuRespVO[]>>({ url: '/wms/item-sku/page', params })
}
