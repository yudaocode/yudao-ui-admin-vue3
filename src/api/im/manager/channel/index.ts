import request from '@/config/axios'

/** 管理后台 - IM 频道分页 Request VO */
export interface ImChannelPageReqVO extends PageParam {
  code?: string // 频道业务码
  name?: string // 频道名称
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 管理后台 - IM 频道新增 / 修改 Request VO */
export interface ImChannelSaveReqVO {
  id?: number // 编号
  code: string // 频道业务码；唯一
  name: string // 频道名称
  avatar?: string // 频道头像
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 管理后台 - IM 频道 Response VO */
export interface ImChannelRespVO {
  id: number // 编号
  code: string // 频道业务码
  name: string // 频道名称
  avatar?: string // 频道头像
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询频道分页 */
export const getManagerChannelPage = async (params: ImChannelPageReqVO) => {
  return await request.get<PageResult<ImChannelRespVO>>({
    url: '/im/manager/channel/page',
    params
  })
}

/** 查询频道 */
export const getManagerChannel = async (id: number) => {
  return await request.get<ImChannelRespVO>({ url: '/im/manager/channel/get', params: { id } })
}

/** 新增频道 */
export const createManagerChannel = async (data: ImChannelSaveReqVO) => {
  return await request.post<number>({ url: '/im/manager/channel/create', data })
}

/** 更新频道 */
export const updateManagerChannel = async (data: ImChannelSaveReqVO) => {
  return await request.put<boolean>({ url: '/im/manager/channel/update', data })
}

/** 删除频道 */
export const deleteManagerChannel = async (id: number) => {
  return await request.delete<boolean>({ url: '/im/manager/channel/delete', params: { id } })
}

/** 查询频道精简列表 */
export const getSimpleChannelList = async (status?: number) => {
  return await request.get<ImChannelRespVO[]>({
    url: '/im/manager/channel/simple-list',
    params: { status }
  })
}
