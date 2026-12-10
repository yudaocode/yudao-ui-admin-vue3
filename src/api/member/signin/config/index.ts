import request from '@/config/axios'

/** 签到规则创建 Request VO */
export interface MemberSignInConfigCreateReqVO {
  day: number // 签到第 x 天
  point: number // 奖励积分
  experience: number // 奖励经验
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 签到规则更新 Request VO */
export interface MemberSignInConfigUpdateReqVO {
  id: number // 规则自增主键
  day: number // 签到第 x 天
  point: number // 奖励积分
  experience: number // 奖励经验
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 签到规则 Response VO */
export interface MemberSignInConfigRespVO {
  id: number // 自增主键
  day: number // 签到第 x 天
  point: number // 奖励积分
  experience: number // 奖励经验
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: Date // 创建时间
}

/** 新增签到规则 */
export const createSignInConfig = async (data: MemberSignInConfigCreateReqVO) => {
  return await request.post<number>({ url: '/member/sign-in/config/create', data })
}

/** 更新签到规则 */
export const updateSignInConfig = async (data: MemberSignInConfigUpdateReqVO) => {
  return await request.put<boolean>({ url: '/member/sign-in/config/update', data })
}

/** 删除签到规则 */
export const deleteSignInConfig = async (id: number) => {
  return await request.delete<boolean>({ url: '/member/sign-in/config/delete?id=' + id })
}

/** 查询签到规则 */
export const getSignInConfig = async (id: number) => {
  return await request.get<MemberSignInConfigRespVO>({ url: '/member/sign-in/config/get?id=' + id })
}

/** 查询签到规则列表 */
export const getSignInConfigList = async () => {
  return await request.get<MemberSignInConfigRespVO[]>({ url: '/member/sign-in/config/list' })
}
