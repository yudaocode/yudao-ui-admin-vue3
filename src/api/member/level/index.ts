import request from '@/config/axios'

/** 会员等级列表筛选 Request VO */
export interface MemberLevelListReqVO {
  name?: string // 等级名称
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 会员等级创建 Request VO */
export interface MemberLevelCreateReqVO {
  name: string // 等级名称
  experience: number // 升级经验
  level: number // 等级
  discountPercent: number // 享受折扣
  icon?: string // 等级图标
  backgroundUrl?: string // 等级背景图
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 会员等级更新 Request VO */
export interface MemberLevelUpdateReqVO {
  id: number // 编号
  name: string // 等级名称
  experience: number // 升级经验
  level: number // 等级
  discountPercent: number // 享受折扣
  icon?: string // 等级图标
  backgroundUrl?: string // 等级背景图
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 会员等级 Response VO */
export interface MemberLevelRespVO {
  id: number // 编号
  name: string // 等级名称
  experience: number // 升级经验
  level: number // 等级
  discountPercent: number // 享受折扣
  icon?: string // 等级图标
  backgroundUrl?: string // 等级背景图
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 会员等级精简 Response VO */
export interface MemberLevelSimpleRespVO {
  id: number // 编号
  name: string // 等级名称
  icon?: string // 等级图标
}

/** 新增会员等级 */
export const createLevel = async (data: MemberLevelCreateReqVO) => {
  return await request.post<number>({ url: '/member/level/create', data })
}

/** 更新会员等级 */
export const updateLevel = async (data: MemberLevelUpdateReqVO) => {
  return await request.put<boolean>({ url: '/member/level/update', data })
}

/** 删除会员等级 */
export const deleteLevel = async (id: number) => {
  return await request.delete<boolean>({ url: '/member/level/delete?id=' + id })
}

/** 查询会员等级 */
export const getLevel = async (id: number) => {
  return await request.get<MemberLevelRespVO>({ url: '/member/level/get?id=' + id })
}

/** 查询会员等级精简列表，只包含被开启的会员等级 */
export const getSimpleLevelList = async () => {
  return await request.get<MemberLevelSimpleRespVO[]>({ url: '/member/level/list-all-simple' })
}

/** 查询会员等级列表 */
export const getLevelList = async (params?: MemberLevelListReqVO) => {
  return await request.get<MemberLevelRespVO[]>({ url: '/member/level/list', params })
}
