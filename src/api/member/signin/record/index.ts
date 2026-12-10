import request from '@/config/axios'

/** 签到记录分页 Request VO */
export interface MemberSignInRecordPageReqVO extends PageParam {
  nickname?: string // 签到用户
  day?: number // 第几天签到
  userId?: number // 用户编号
  createTime?: string[] // 签到时间
}

/** 签到记录 Response VO */
export interface MemberSignInRecordRespVO {
  id: number // 签到自增 id
  userId: number // 签到用户
  nickname?: string // 昵称
  day: number // 第几天签到
  point: number // 签到的积分
  createTime: Date // 签到时间
}

/** 查询签到记录分页 */
export const getSignInRecordPage = async (params: MemberSignInRecordPageReqVO) => {
  return await request.get<PageResult<MemberSignInRecordRespVO[]>>({
    url: '/member/sign-in/record/page',
    params
  })
}
