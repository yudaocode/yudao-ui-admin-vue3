import request from '@/config/axios'
import type { ProductSkuRespVO, ProductSpuRespVO } from '@/api/mall/product/spu'

/** 拼团活动分页 Request VO */
export interface CombinationActivityPageReqVO extends PageParam {
  name?: string // 拼团名称
  status?: number // 活动状态
}

/** 拼团活动的分页项 Response VO */
export interface CombinationActivityPageItemRespVO {
  name: string // 拼团名称
  spuId: number // 商品 SPU 编号
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限购数量
  startTime: Date // 活动时间
  endTime: Date // 活动时间
  userSize: number // 开团人数
  virtualGroup: boolean // 虚拟成团
  limitDuration: number // 限制时长（小时）
  id: number // 活动编号
  createTime: Date // 创建时间
  status: number // 活动状态
  products: CombinationProductRespVO[] // 拼团商品
  spuName: string // 商品名称
  picUrl: string // 商品主图
  marketPrice: number // 商品市场价，单位：分
  groupCount: number // 开团组数
  groupSuccessCount: number // 成团组数
  recordCount: number // 购买次数
}

/** 拼团商品 Response VO */
export interface CombinationProductRespVO {
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  combinationPrice: number // 拼团价格，单位：分
  id: number // 编号
  createTime: Date // 创建时间
}

/** 拼团活动 Response VO */
export interface CombinationActivityRespVO {
  name: string // 拼团名称
  spuId: number // 商品 SPU 编号
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限购数量
  startTime: Date // 活动时间
  endTime: Date // 活动时间
  virtualGroup: boolean // 虚拟成团
  limitDuration: number // 限制时长（小时）
  id: number // 活动编号
  createTime: Date // 创建时间
  userSize: number // 开团人数
  products: CombinationProductRespVO[] // 拼团商品
  spuName: string // 商品 SPU 名字
  picUrl: string // 商品图片
  marketPrice: number // 商品市场价，单位：分
  combinationPrice: number // 拼团金额，单位：分
}

/** 拼团活动创建 Request VO */
export interface CombinationActivityCreateReqVO {
  name: string // 拼团名称
  spuId: number // 商品 SPU 编号
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限购数量
  startTime: Date // 活动时间
  endTime: Date // 活动时间
  userSize: number // 开团人数
  virtualGroup: boolean // 虚拟成团
  limitDuration: number // 限制时长（小时）
  products?: CombinationProductBaseVO[] // 拼团商品
}

/** CombinationProductBaseVO */
export interface CombinationProductBaseVO {
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  combinationPrice: number // 拼团价格，单位：分
}

/** 拼团活动更新 Request VO */
export interface CombinationActivityUpdateReqVO {
  name: string // 拼团名称
  spuId: number // 商品 SPU 编号
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限购数量
  startTime: Date // 活动时间
  endTime: Date // 活动时间
  userSize: number // 开团人数
  virtualGroup: boolean // 虚拟成团
  limitDuration: number // 限制时长（小时）
  id: number // 活动编号
  products?: CombinationProductBaseVO[] // 拼团商品
}

export interface SpuExtension extends ProductSpuRespVO {
  skus: SkuExtension[] // 重写类型
}

// 扩展 Sku 配置
export type SkuExtension = ProductSkuRespVO & {
  productConfig: CombinationProductBaseVO
}

/** 查询拼团活动分页 */
export const getCombinationActivityPage = async (params: CombinationActivityPageReqVO) => {
  return await request.get<PageResult<CombinationActivityPageItemRespVO[]>>({
    url: '/promotion/combination-activity/page',
    params
  })
}

/** 查询拼团活动 */
export const getCombinationActivity = async (id: number) => {
  return await request.get<CombinationActivityRespVO>({
    url: '/promotion/combination-activity/get?id=' + id
  })
}

/** 查询指定编号的拼团活动列表 */
export const getCombinationActivityListByIds = (ids: number[]) => {
  return request.get<CombinationActivityRespVO[]>({
    url: `/promotion/combination-activity/list-by-ids?ids=${ids}`
  })
}

/** 新增拼团活动 */
export const createCombinationActivity = async (data: CombinationActivityCreateReqVO) => {
  return await request.post<number>({ url: '/promotion/combination-activity/create', data })
}

/** 更新拼团活动 */
export const updateCombinationActivity = async (data: CombinationActivityUpdateReqVO) => {
  return await request.put<boolean>({ url: '/promotion/combination-activity/update', data })
}

/** 关闭拼团活动 */
export const closeCombinationActivity = async (id: number) => {
  return await request.put<boolean>({ url: '/promotion/combination-activity/close?id=' + id })
}

/** 删除拼团活动 */
export const deleteCombinationActivity = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/combination-activity/delete?id=' + id })
}
