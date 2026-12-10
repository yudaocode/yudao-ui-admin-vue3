import request from '@/config/axios'
import type { ProductSkuRespVO, ProductSpuRespVO } from '@/api/mall/product/spu'

/** 砍价活动分页 Request VO */
export interface BargainActivityPageReqVO extends PageParam {
  name?: string // 砍价名称
  status?: number // 活动状态
}

/** 砍价活动的分页项 Response VO */
export interface BargainActivityPageItemRespVO {
  name: string // 砍价活动名称
  spuId?: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
  totalLimitCount: number // 总限购数量
  startTime: Date // 活动开始时间
  endTime: Date // 活动结束时间
  helpMaxCount: number // 最大助力次数
  bargainCount: number // 最大帮砍次数
  randomMinPrice: number // 用户每次砍价的最小金额
  randomMaxPrice: number // 用户每次砍价的最大金额
  id: number // 活动编号
  spuName: string // 商品名称
  picUrl: string // 商品主图
  status: number // 活动状态
  totalStock: number // 活动总库存
  createTime: Date // 创建时间
  recordUserCount: number // 总砍价的用户数量
  recordSuccessUserCount: number // 成功砍价的用户数量
  helpUserCount: number // 帮助砍价的用户数量
}

/** 砍价活动 Response VO */
export interface BargainActivityRespVO {
  name: string // 砍价活动名称
  spuId?: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
  totalLimitCount: number // 总限购数量
  startTime: Date // 活动开始时间
  endTime: Date // 活动结束时间
  helpMaxCount: number // 最大助力次数
  bargainCount: number // 最大帮砍次数
  randomMinPrice: number // 用户每次砍价的最小金额
  randomMaxPrice: number // 用户每次砍价的最大金额
  id: number // 活动编号
  status: number // 活动状态
  createTime: Date // 创建时间
}

/** 砍价活动创建 Request VO */
export interface BargainActivityCreateReqVO {
  name: string // 砍价活动名称
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
  totalLimitCount: number // 总限购数量
  startTime: Date // 活动开始时间
  endTime: Date // 活动结束时间
  helpMaxCount: number // 最大助力次数
  bargainCount: number // 最大帮砍次数
  randomMinPrice: number // 用户每次砍价的最小金额
  randomMaxPrice: number // 用户每次砍价的最大金额
}

/** 砍价活动更新 Request VO */
export interface BargainActivityUpdateReqVO {
  name: string // 砍价活动名称
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
  totalLimitCount: number // 总限购数量
  startTime: Date // 活动开始时间
  endTime: Date // 活动结束时间
  helpMaxCount: number // 最大助力次数
  bargainCount: number // 最大帮砍次数
  randomMinPrice: number // 用户每次砍价的最小金额
  randomMaxPrice: number // 用户每次砍价的最大金额
  id: number // 活动编号
}

// 砍价活动所需属性。选择的商品和属性的时候使用方便使用活动的通用封装
export interface BargainProductVO {
  spuId: number
  skuId: number
  bargainFirstPrice: number // 砍价起始价格，单位：分
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
}

export interface SpuExtension extends ProductSpuRespVO {
  skus: SkuExtension[] // 重写类型
}

// 扩展 Sku 配置
export type SkuExtension = ProductSkuRespVO & {
  productConfig: BargainProductVO
}

/** 查询砍价活动分页 */
export const getBargainActivityPage = async (params: BargainActivityPageReqVO) => {
  return await request.get<PageResult<BargainActivityPageItemRespVO[]>>({
    url: '/promotion/bargain-activity/page',
    params
  })
}

/** 查询砍价活动 */
export const getBargainActivity = async (id: number) => {
  return await request.get<BargainActivityRespVO>({
    url: '/promotion/bargain-activity/get?id=' + id
  })
}

/** 新增砍价活动 */
export const createBargainActivity = async (data: BargainActivityCreateReqVO) => {
  return await request.post<number>({ url: '/promotion/bargain-activity/create', data })
}

/** 更新砍价活动 */
export const updateBargainActivity = async (data: BargainActivityUpdateReqVO) => {
  return await request.put<boolean>({ url: '/promotion/bargain-activity/update', data })
}

/** 关闭砍价活动 */
export const closeBargainActivity = async (id: number) => {
  return await request.put<boolean>({ url: '/promotion/bargain-activity/close?id=' + id })
}

/** 删除砍价活动 */
export const deleteBargainActivity = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/bargain-activity/delete?id=' + id })
}
