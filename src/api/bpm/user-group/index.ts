import request from '@/config/axios'

/** 用户组分页查询 Request VO */
export interface BpmUserGroupPageReqVO extends PageParam {
  id?: number // 编号
  name?: string // 组名
  status?: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 用户组新增/修改 Request VO */
export interface BpmUserGroupSaveReqVO {
  id?: number // 编号
  name: string // 组名
  description: string // 描述
  userIds: number[] // 成员编号数组
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 用户组 Response VO */
export interface BpmUserGroupRespVO {
  id: number // 编号
  name: string // 组名
  description: string // 描述
  userIds: number[] // 成员编号数组
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 新增用户组 */
export const createUserGroup = async (data: BpmUserGroupSaveReqVO) => {
  return await request.post<number>({
    url: '/bpm/user-group/create',
    data: data
  })
}

/** 更新用户组 */
export const updateUserGroup = async (data: BpmUserGroupSaveReqVO) => {
  return await request.put<boolean>({
    url: '/bpm/user-group/update',
    data: data
  })
}

/** 删除用户组 */
export const deleteUserGroup = async (id: number) => {
  return await request.delete<boolean>({ url: '/bpm/user-group/delete?id=' + id })
}

/** 查询用户组 */
export const getUserGroup = async (id: number) => {
  return await request.get<BpmUserGroupRespVO>({ url: '/bpm/user-group/get?id=' + id })
}

/** 查询用户组分页 */
export const getUserGroupPage = async (params: BpmUserGroupPageReqVO) => {
  return await request.get<PageResult<BpmUserGroupRespVO>>({
    url: '/bpm/user-group/page',
    params
  })
}

/** 查询用户组精简列表 */
export const getSimpleUserGroupList = async () => {
  return await request.get<BpmUserGroupRespVO[]>({ url: '/bpm/user-group/simple-list' })
}
