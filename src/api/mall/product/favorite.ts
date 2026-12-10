import request from '@/config/axios'
import type { ProductSkuRespVO } from '@/api/mall/product/spu'

/** 商品收藏分页 Request VO */
export interface ProductFavoritePageReqVO extends PageParam {
  userId?: number // 用户编号
}

/** 商品收藏 Response VO */
export interface ProductFavoriteRespVO {
  id: number // 商品 SPU 编号
  name: string // 商品名称
  keyword: string // 关键字
  introduction: string // 商品简介
  description: string // 商品详情
  categoryId: number // 商品分类编号
  brandId: number // 商品品牌编号
  picUrl: string // 商品封面图
  sliderPicUrls: string[] // 商品轮播图
  sort: number // 排序字段
  status: number // 商品状态
  createTime: Date // 商品创建时间
  specType: boolean // 规格类型
  price: number // 商品价格
  marketPrice: number // 市场价，单位使用：分
  costPrice: number // 成本价，单位使用：分
  stock: number // 商品库存
  skus?: ProductSkuRespVO[] // SKU 数组
  deliveryTypes: number[] // 配送方式数组
  deliveryTemplateId: number // 物流配置模板编号
  giveIntegral: number // 赠送积分
  subCommissionType: boolean // 分销类型
  salesCount: number // 商品销量
  virtualSalesCount?: number // 虚拟销量
  browseCount: number // 浏览量
  userId: number // userId
  spuId: number // spuId
}

/** 查询商品收藏分页 */
export const getFavoritePage = async (params: ProductFavoritePageReqVO) => {
  return await request.get<PageResult<ProductFavoriteRespVO[]>>({
    url: '/product/favorite/page',
    params
  })
}
