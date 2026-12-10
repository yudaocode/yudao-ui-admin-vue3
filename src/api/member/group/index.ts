import request from '@/config/axios'

/** 用户分组分页 Request VO */
export interface MemberGroupPageReqVO extends PageParam {
  name?: string // 名称
  status?: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 用户分组创建 Request VO */
export interface MemberGroupCreateReqVO {
  name: string // 名称
  remark?: string // 备注
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 用户分组更新 Request VO */
export interface MemberGroupUpdateReqVO {
  id: number // 编号
  name: string // 名称
  remark?: string // 备注
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 用户分组 Response VO */
export interface MemberGroupRespVO {
  id: number // 编号
  name: string // 名称
  remark: string // 备注
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 用户分组精简 Response VO */
export interface MemberGroupSimpleRespVO {
  id: number // 编号
  name: string // 名称
}

/** 新增用户分组 */
export const createGroup = async (data: MemberGroupCreateReqVO) => {
  return await request.post<number>({ url: '/member/group/create', data })
}

/** 更新用户分组 */
export const updateGroup = async (data: MemberGroupUpdateReqVO) => {
  return await request.put<boolean>({ url: '/member/group/update', data })
}

/** 删除用户分组 */
export const deleteGroup = async (id: number) => {
  return await request.delete<boolean>({ url: '/member/group/delete?id=' + id })
}

/** 查询用户分组 */
export const getGroup = async (id: number) => {
  return await request.get<MemberGroupRespVO>({ url: '/member/group/get?id=' + id })
}

/** 查询用户分组精简列表，只包含被开启的用户分组 */
export const getSimpleGroupList = async () => {
  return await request.get<MemberGroupSimpleRespVO[]>({ url: '/member/group/list-all-simple' })
}

/** 查询用户分组分页 */
export const getGroupPage = async (params: MemberGroupPageReqVO) => {
  return await request.get<PageResult<MemberGroupRespVO[]>>({ url: '/member/group/page', params })
}
