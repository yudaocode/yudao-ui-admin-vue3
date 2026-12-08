import request from '@/config/axios'

/** 砍价助力分页 Request VO */
export interface BargainHelpPageReqVO extends PageParam {
  recordId?: number // 砍价记录编号
}

/** 砍价助力 Response VO */
export interface BargainHelpRespVO {
  userId: number // 用户编号
  activityId: number // 砍价活动名称
  recordId: number // 砍价记录编号
  reducePrice: number // 减少砍价，单位：分
  id: number // 砍价助力编号
  createTime: Date // 创建时间
  nickname?: string // 用户昵称
  avatar: string // 用户头像
}

/** 获得砍价助力分页 */
export const getBargainHelpPage = async (params: BargainHelpPageReqVO) => {
  return await request.get<PageResult<BargainHelpRespVO[]>>({
    url: '/promotion/bargain-help/page',
    params
  })
}
