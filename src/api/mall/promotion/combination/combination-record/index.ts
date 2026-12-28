import type { CombinationActivityRespVO } from '@/api/mall/promotion/combination/combination-activity'
import request from '@/config/axios'

/** 拼团记录分页 Request VO */
export interface CombinationRecordPageReqVO extends PageParam {
  status?: number // 活动状态
  headId?: number // 团长编号
  createTime?: string[] // 创建时间
}

/** 拼团记录的分页项 Response VO */
export interface CombinationRecordPageItemRespVO {
  id: number // 拼团记录编号
  activityId: number // 拼团活动编号
  headId: number // 团长编号
  userId: number // 用户编号
  nickname?: string // 用户昵称
  avatar: string // 用户头像
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  spuName: string // 商品名字
  picUrl: string // 商品图片
  expireTime: Date // 过期时间
  userSize: number // 可参团人数
  userCount: number // 已参团人数
  status: number // 拼团状态
  virtualGroup: boolean // 是否虚拟成团
  startTime: Date // 开始时间 (订单付款后开始的时间)
  endTime: Date // 结束时间（成团时间/失败时间）
  headNickname?: string // 团长昵称
  activity?: CombinationActivityRespVO // 拼团活动
}

/** 拼团记录信息统计 Response VO */
export interface CombinationRecordSummaryRespVO {
  userCount: number // 所有拼团记录
  successCount: number // 成团记录
  virtualGroupCount: number // 虚拟成团记录
}

/** 查询拼团记录分页 */
export const getCombinationRecordPage = async (params: CombinationRecordPageReqVO) => {
  return await request.get<PageResult<CombinationRecordPageItemRespVO>>({
    url: '/promotion/combination-record/page',
    params
  })
}

/** 查询拼团记录概要 */
export const getCombinationRecordSummary = async () => {
  return await request.get<CombinationRecordSummaryRespVO>({
    url: '/promotion/combination-record/get-summary'
  })
}
