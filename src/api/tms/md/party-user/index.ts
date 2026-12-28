import request from '@/config/axios'

/** TMS 协同账号绑定 Request VO */
export interface TmsPartyUserBindReqVO {
  partyType: number // 协同方，参见 TmsPartyTypeEnum 枚举
  partyId: number // 协同方编号
  userId: number // 系统用户编号
  remark?: string // 备注
}

/** TMS 协同账号修改状态 Request VO */
export interface TmsPartyUserUpdateStatusReqVO {
  id: number // 编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** TMS 协同账号绑定 Response VO */
export interface TmsPartyUserRespVO {
  id: number // 编号
  partyType: number // 协同方，参见 TmsPartyTypeEnum 枚举
  partyId: number // 协同方编号
  userId: number // 系统用户编号
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  createTime?: Date // 创建时间
  partyName?: string // 协同方名称
  username?: string // 登录账号
  nickname?: string // 用户昵称
  mobile?: string // 手机号
  userStatus?: number // 系统账号状态，参见 CommonStatusEnum 枚举
}

/** 绑定协同账号 */
export const bindPartyUser = async (data: TmsPartyUserBindReqVO) => {
  return await request.post<number>({ url: '/tms/party-user/bind', data })
}

/** 更新协同账号绑定状态 */
export const updatePartyUserStatus = async (data: TmsPartyUserUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/tms/party-user/update-status', data })
}

/** 解绑协同账号 */
export const unbindPartyUser = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/party-user/unbind', params: { id } })
}

/** 查询协同账号绑定列表 */
export const getPartyUserList = async (partyType: number, partyId: number) => {
  return await request.get<TmsPartyUserRespVO[]>({
    url: '/tms/party-user/list',
    params: { partyType, partyId }
  })
}

/** 查询当前账号的协同方绑定 */
export const getMyPartyUser = async () => {
  return await request.get<TmsPartyUserRespVO | null>({ url: '/tms/party-user/my' })
}
