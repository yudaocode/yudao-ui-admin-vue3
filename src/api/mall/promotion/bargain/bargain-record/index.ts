import type { BargainActivityRespVO } from '@/api/mall/promotion/bargain/bargain-activity'
import request from '@/config/axios'

/** 砍价记录分页 Request VO */
export interface BargainRecordPageReqVO extends PageParam {
  status?: number // 砍价状态
  createTime?: string[] // 创建时间
}

/** 砍价记录的分页项 Response VO */
export interface BargainRecordPageItemRespVO {
  activityId: number // 砍价活动编号
  userId: number // 用户编号
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格，单位：分
  bargainPrice: number // 当前砍价，单位：分
  status: number // 砍价状态
  orderId?: number // 订单编号
  endTime: Date // 结束时间
  id: number // 记录编号
  createTime: Date // 创建时间
  helpCount: number // 帮砍次数
  nickname?: string // 用户昵称
  avatar: string // 用户头像
  activity?: BargainActivityRespVO // 砍价活动
}

/** 查询砍价记录分页 */
export const getBargainRecordPage = async (params: BargainRecordPageReqVO) => {
  return await request.get<PageResult<BargainRecordPageItemRespVO>>({
    url: '/promotion/bargain-record/page',
    params
  })
}
