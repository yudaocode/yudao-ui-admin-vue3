import request from '@/config/axios'

/** 用户积分记录分页 Request VO */
export interface MemberPointRecordPageReqVO extends PageParam {
  nickname?: string // 用户昵称
  userId?: number // 用户编号
  bizType?: number // 业务类型，参见 MemberPointBizTypeEnum 枚举
  title?: string // 积分标题
  createTime?: string[] // 创建时间
}

/** 用户积分记录 Response VO */
export interface MemberPointRecordRespVO {
  id: number // 自增主键
  userId: number // 用户编号
  nickname?: string // 昵称
  bizId: string // 业务编码
  bizType: number // 业务类型，参见 MemberPointBizTypeEnum 枚举
  title: string // 积分标题
  description?: string // 积分描述
  point: number // 积分
  totalPoint: number // 变动后的积分
  createTime: Date // 发生时间
}

/** 查询用户积分记录分页 */
export const getPointRecordPage = async (params: MemberPointRecordPageReqVO) => {
  return await request.get<PageResult<MemberPointRecordRespVO>>({
    url: '/member/point/record/page',
    params
  })
}
