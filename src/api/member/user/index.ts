import request from '@/config/axios'

/** 会员用户分页 Request VO */
export interface MemberUserPageReqVO extends PageParam {
  id?: number // 会员编号
  mobile?: string // 手机号
  email?: string // 邮箱
  nickname?: string // 用户昵称
  status?: number // 状态，参见 CommonStatusEnum 枚举
  loginDate?: string[] // 最后登录时间
  createTime?: string[] // 创建时间
  tagIds?: number[] // 会员标签编号列表
  levelId?: number // 会员等级编号
  groupId?: number // 用户分组编号
}

/** 会员用户更新 Request VO */
export interface MemberUserUpdateReqVO {
  id: number // 编号
  mobile: string // 手机号
  status: number // 状态，参见 CommonStatusEnum 枚举
  email?: string // 邮箱
  nickname: string // 用户昵称
  introduction?: string // 个人简介
  avatar?: string // 头像
  name?: string // 真实姓名
  sex?: number // 用户性别，参见 SexEnum 枚举
  areaId?: number // 所在地编号
  areaName?: string // 所在地全称
  birthday?: number // 出生日期
  mark?: string // 会员备注
  tagIds?: number[] // 会员标签
  levelId?: number // 会员等级编号
  groupId?: number // 用户分组编号
}

/** 会员用户 Response VO */
export interface MemberUserRespVO {
  id: number // 编号
  mobile: string // 手机号
  status: number // 状态，参见 CommonStatusEnum 枚举
  email?: string // 邮箱
  nickname: string // 用户昵称
  introduction?: string // 个人简介
  avatar: string // 头像
  name?: string // 真实姓名
  sex?: number // 用户性别，参见 SexEnum 枚举
  areaId?: number // 所在地编号
  areaName?: string // 所在地全称
  birthday?: number // 出生日期
  mark?: string // 会员备注
  tagIds?: number[] // 会员标签
  levelId?: number // 会员等级编号
  groupId?: number // 用户分组编号
  registerIp: string // 注册 IP
  loginIp: string // 最后登录 IP
  loginDate: number // 最后登录时间
  createTime: number // 创建时间
  point: number // 积分
  totalPoint: number // 总积分
  tagNames?: string[] // 会员标签
  levelName?: string // 会员等级
  groupName?: string // 用户分组
  experience: number // 用户经验值
}

/** 会员用户更新等级 Request VO */
export interface MemberUserUpdateLevelReqVO {
  id: number // 用户编号
  levelId?: number // 用户等级编号，取消用户等级时为空
  reason: string // 修改原因
}

/** 会员用户更新积分 Request VO */
export interface MemberUserUpdatePointReqVO {
  id: number // 用户编号
  point: number // 变动积分，正数为增加，负数为减少
}

/** 更新会员用户 */
export const updateUser = async (data: MemberUserUpdateReqVO) => {
  return await request.put<boolean>({ url: '/member/user/update', data })
}

/** 更新会员用户等级 */
export const updateUserLevel = async (data: MemberUserUpdateLevelReqVO) => {
  return await request.put<boolean>({ url: '/member/user/update-level', data })
}

/** 更新会员用户积分 */
export const updateUserPoint = async (data: MemberUserUpdatePointReqVO) => {
  return await request.put<boolean>({ url: '/member/user/update-point', data })
}

/** 查询会员用户 */
export const getUser = async (id: number) => {
  return await request.get<MemberUserRespVO>({ url: '/member/user/get?id=' + id })
}

/** 查询会员用户分页 */
export const getUserPage = async (params: MemberUserPageReqVO) => {
  return await request.get<PageResult<MemberUserRespVO[]>>({ url: '/member/user/page', params })
}

/** 查询可选择的会员分页 */
export const getUserSelectPage = async (params: MemberUserPageReqVO) => {
  return await request.get<PageResult<MemberUserRespVO[]>>({
    url: '/member/user/select-page',
    params
  })
}

/** 按编号查询已选会员列表 */
export const getUserSelectList = async (ids: number[]) => {
  return await request.get<MemberUserRespVO[]>({
    url: '/member/user/select-list',
    params: { ids: ids.join(',') }
  })
}
