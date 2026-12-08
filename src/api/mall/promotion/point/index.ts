import request from '@/config/axios'
import type { ProductSkuRespVO, ProductSpuRespVO } from '@/api/mall/product/spu'

/** 积分商城活动分页 Request VO */
export interface PointActivityPageReqVO extends PageParam {
  status?: number // 活动状态
}

/** 积分商城活动 Response VO */
export interface PointActivityRespVO {
  id: number // 积分商城活动编号
  spuId: number // 积分商城活动商品
  status: number // 活动状态
  stock: number // 积分商城活动库存
  totalStock: number // 积分商城活动总库存
  remark?: string // 备注
  sort: number // 排序
  createTime: Date // 创建时间
  products: PointProductRespVO[] // 积分商城商品
  spuName: string // 商品名称
  picUrl: string // 商品主图
  marketPrice: number // 商品市场价，单位：分
  point: number // 兑换积分
  price: number // 兑换金额，单位：分
}

/** 积分商城商品 Response VO */
export interface PointProductRespVO {
  id: number // 积分商城商品编号
  activityId: number // 积分商城活动编号
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  count: number // 可兑换数量
  point: number // 兑换积分
  price: number // 兑换金额，单位：分
  stock: number // 积分商城商品库存
  activityStatus: number // 积分商城商品状态
}

/** 积分商城活动新增/修改 Request VO */
export interface PointActivitySaveReqVO {
  id?: number // 积分商城活动编号
  spuId: number // 积分商城活动商品
  remark?: string // 备注
  sort: number // 排序
  products?: PointProductSaveReqVO[] // 积分商城商品
}

/** 积分商城商品新增/修改 Request VO */
export interface PointProductSaveReqVO {
  id?: number // 积分商城商品编号
  activityId: number // 积分商城活动 id
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  count: number // 可兑换数量
  point: number // 兑换积分
  price: number // 兑换金额，单位：分
  stock: number // 积分商城商品库存
  activityStatus: number // 积分商城商品状态
}

export interface SpuExtension extends ProductSpuRespVO {
  skus: SkuExtension[] // 重写类型
}

export interface SpuExtension0 extends ProductSpuRespVO {
  pointStock: number // 积分商城活动库存
  pointTotalStock: number // 积分商城活动总库存
  point: number // 兑换积分
  pointPrice: number // 兑换金额，单位：分
}

// 扩展 Sku 配置
export type SkuExtension = ProductSkuRespVO & {
  productConfig: Partial<PointProductSaveReqVO>
}

/** 获得积分商城活动分页 */
export const getPointActivityPage = async (params: PointActivityPageReqVO) => {
  return await request.get<PageResult<PointActivityRespVO[]>>({
    url: '/promotion/point-activity/page',
    params
  })
}

/** 获得积分商城活动 */
export const getPointActivity = async (id: number) => {
  return await request.get<PointActivityRespVO>({ url: '/promotion/point-activity/get?id=' + id })
}

/** 获得积分商城活动列表，基于活动编号数组 */
export const getPointActivityListByIds = async (ids: number[]) => {
  return request.get<PointActivityRespVO[]>({
    url: `/promotion/point-activity/list-by-ids?ids=${ids}`
  })
}

/** 创建积分商城活动 */
export const createPointActivity = async (data: PointActivitySaveReqVO) => {
  return await request.post<number>({ url: '/promotion/point-activity/create', data })
}

/** 更新积分商城活动 */
export const updatePointActivity = async (data: PointActivitySaveReqVO) => {
  return await request.put<boolean>({ url: '/promotion/point-activity/update', data })
}

/** 删除积分商城活动 */
export const deletePointActivity = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/point-activity/delete?id=' + id })
}

/** 关闭积分商城活动 */
export const closePointActivity = async (id: number) => {
  return await request.put<boolean>({ url: '/promotion/point-activity/close?id=' + id })
}
