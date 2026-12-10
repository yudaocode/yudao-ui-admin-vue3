import request from '@/config/axios'

/** 会员经验记录分页 Request VO */
export interface MemberExperienceRecordPageReqVO extends PageParam {
  userId?: number // 用户编号
  bizId?: string // 业务编号
  bizType?: number // 业务类型，参见 MemberExperienceBizTypeEnum 枚举
  title?: string // 标题
  createTime?: string[] // 创建时间
}

/** 会员经验记录 Response VO */
export interface MemberExperienceRecordRespVO {
  id: number // 编号
  userId: number // 用户编号
  bizId: string // 业务编号
  bizType: number // 业务类型，参见 MemberExperienceBizTypeEnum 枚举
  title: string // 标题
  experience: number // 经验
  totalExperience: number // 变更后的经验
  description: string // 描述
  createTime: Date // 创建时间
}

/** 查询会员经验记录 */
export const getExperienceRecord = async (id: number) => {
  return await request.get<MemberExperienceRecordRespVO>({
    url: '/member/experience-record/get?id=' + id
  })
}

/** 查询会员经验记录分页 */
export const getExperienceRecordPage = async (params: MemberExperienceRecordPageReqVO) => {
  return await request.get<PageResult<MemberExperienceRecordRespVO[]>>({
    url: '/member/experience-record/page',
    params
  })
}
