import request from '@/config/axios'
import type { ProductSkuRespVO, ProductSpuRespVO } from '@/api/mall/product/spu'

/** 限时折扣活动分页 Request VO */
export interface DiscountActivityPageReqVO extends PageParam {
  name?: string // 活动标题
  status?: number // 活动状态
  createTime?: string[] // 创建时间
}

/** 限时折扣活动 Response VO */
export interface DiscountActivityRespVO {
  name: string // 活动标题
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  remark?: string // 备注
  id: number // 活动编号
  status: number // 活动状态
  createTime: Date // 创建时间
  products: DiscountActivityProductVO[] // 限时折扣商品
}

/** 商品 */
export interface DiscountActivityProductVO {
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  discountType: number // 优惠类型
  discountPercent?: number // 折扣百分比
  discountPrice?: number // 优惠金额
}

/** 限时折扣活动创建 Request VO */
export interface DiscountActivityCreateReqVO {
  name: string // 活动标题
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  remark?: string // 备注
  products: DiscountActivityProductVO[]
}

/** 限时折扣活动更新 Request VO */
export interface DiscountActivityUpdateReqVO {
  name: string // 活动标题
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  remark?: string // 备注
  id: number // 活动编号
  products: DiscountActivityProductVO[]
}

export interface SpuExtension extends ProductSpuRespVO {
  skus: SkuExtension[] // 重写类型
}

// 扩展 Sku 配置
export type SkuExtension = ProductSkuRespVO & {
  productConfig: DiscountActivityProductVO
}

/** 查询限时折扣活动分页 */
export const getDiscountActivityPage = async (params: DiscountActivityPageReqVO) => {
  return await request.get<PageResult<DiscountActivityRespVO[]>>({
    url: '/promotion/discount-activity/page',
    params
  })
}

/** 查询限时折扣活动 */
export const getDiscountActivity = async (id: number) => {
  return await request.get<DiscountActivityRespVO>({
    url: '/promotion/discount-activity/get?id=' + id
  })
}

/** 新增限时折扣活动 */
export const createDiscountActivity = async (data: DiscountActivityCreateReqVO) => {
  return await request.post<number>({ url: '/promotion/discount-activity/create', data })
}

/** 更新限时折扣活动 */
export const updateDiscountActivity = async (data: DiscountActivityUpdateReqVO) => {
  return await request.put<boolean>({ url: '/promotion/discount-activity/update', data })
}

/** 关闭限时折扣活动 */
export const closeDiscountActivity = async (id: number) => {
  return await request.put<boolean>({ url: '/promotion/discount-activity/close?id=' + id })
}

/** 删除限时折扣活动 */
export const deleteDiscountActivity = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/discount-activity/delete?id=' + id })
}
