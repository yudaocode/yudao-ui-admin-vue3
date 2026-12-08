import request from '@/config/axios'
import type { ProductSkuRespVO, ProductSpuRespVO } from '@/api/mall/product/spu'

/** 秒杀活动分页 Request VO */
export interface SeckillActivityPageReqVO extends PageParam {
  name?: string // 秒杀活动名称
  status?: number // 活动状态
  configId?: number // 秒杀时段id
  createTime?: string[] // 创建时间
}

/** 秒杀活动 Response VO */
export interface SeckillActivityRespVO {
  spuId: number // 秒杀活动商品 id
  name: string // 秒杀活动名称
  remark?: string // 备注
  startTime: Date // 活动开始时间
  endTime: Date // 活动结束时间
  sort: number // 排序
  configIds: number[] // 秒杀时段 id
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限够数量
  id: number // 秒杀活动 id
  products: SeckillProductRespVO[] // 秒杀商品
  status: number // 活动状态
  totalPrice: number // 订单实付金额，单位：分
  stock: number // 秒杀库存
  totalStock: number // 秒杀总库存
  orderCount: number // 新增订单数
  userCount: number // 付款人数
  createTime: Date // 创建时间
  spuName: string // 商品名称
  picUrl: string // 商品主图
  marketPrice: number // 商品市场价，单位：分
  seckillPrice: number // 秒杀金额，单位：分
}

/** 秒杀参与商品 Response VO */
export interface SeckillProductRespVO {
  skuId: number // 商品sku_id
  seckillPrice: number // 秒杀金额，单位：分
  stock: number // 秒杀库存
  id: number // 秒杀参与商品编号
  createTime: Date // 创建时间
}

/** 秒杀活动的详细 Response VO */
export interface SeckillActivityDetailRespVO {
  spuId: number // 秒杀活动商品 id
  name: string // 秒杀活动名称
  remark?: string // 备注
  startTime: Date // 活动开始时间
  endTime: Date // 活动结束时间
  sort: number // 排序
  configIds: number[] // 秒杀时段 id
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限够数量
  id: number // 秒杀活动id
  products: SeckillProductRespVO[] // 秒杀商品
}

/** 秒杀活动创建 Request VO */
export interface SeckillActivityCreateReqVO {
  spuId: number // 秒杀活动商品 id
  name: string // 秒杀活动名称
  remark?: string // 备注
  startTime: Date // 活动开始时间
  endTime: Date // 活动结束时间
  sort: number // 排序
  configIds: number[] // 秒杀时段 id
  totalLimitCount?: number // 总限购数量
  singleLimitCount?: number // 单次限够数量
  products?: SeckillProductBaseVO[] // 秒杀商品
}

/** SeckillProductBaseVO */
export interface SeckillProductBaseVO {
  skuId: number // 商品sku_id
  seckillPrice: number // 秒杀金额，单位：分
  stock: number // 秒杀库存
}

/** 秒杀活动更新 Request VO */
export interface SeckillActivityUpdateReqVO {
  spuId: number // 秒杀活动商品 id
  name: string // 秒杀活动名称
  remark?: string // 备注
  startTime: Date // 活动开始时间
  endTime: Date // 活动结束时间
  sort: number // 排序
  configIds: number[] // 秒杀时段 id
  totalLimitCount?: number // 总限购数量
  singleLimitCount?: number // 单次限够数量
  id?: number // 秒杀活动id
  products?: SeckillProductBaseVO[] // 秒杀商品
}

export interface SpuExtension extends ProductSpuRespVO {
  skus: SkuExtension[] // 重写类型
}

// 扩展 Sku 配置
export type SkuExtension = ProductSkuRespVO & {
  productConfig: SeckillProductBaseVO & { spuId?: number } // spuId 沿用原提交结构（后端不接收）
}

/** 获得秒杀活动分页 */
export const getSeckillActivityPage = async (params: SeckillActivityPageReqVO) => {
  return await request.get<PageResult<SeckillActivityRespVO[]>>({
    url: '/promotion/seckill-activity/page',
    params
  })
}

/** 获得秒杀活动列表，基于活动编号数组 */
export const getSeckillActivityListByIds = (ids: number[]) => {
  return request.get<SeckillActivityRespVO[]>({
    url: `/promotion/seckill-activity/list-by-ids?ids=${ids}`
  })
}

/** 获得秒杀活动 */
export const getSeckillActivity = async (id: number) => {
  return await request.get<SeckillActivityDetailRespVO>({
    url: '/promotion/seckill-activity/get?id=' + id
  })
}

/** 创建秒杀活动 */
export const createSeckillActivity = async (data: SeckillActivityCreateReqVO) => {
  return await request.post<number>({ url: '/promotion/seckill-activity/create', data })
}

/** 更新秒杀活动 */
export const updateSeckillActivity = async (data: SeckillActivityUpdateReqVO) => {
  return await request.put<boolean>({ url: '/promotion/seckill-activity/update', data })
}

/** 关闭秒杀活动 */
export const closeSeckillActivity = async (id: number) => {
  return await request.put<boolean>({ url: '/promotion/seckill-activity/close?id=' + id })
}

/** 删除秒杀活动 */
export const deleteSeckillActivity = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/seckill-activity/delete?id=' + id })
}
