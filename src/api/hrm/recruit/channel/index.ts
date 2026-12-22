import request from '@/config/axios'

/** 招聘渠道 VO */
export interface HrmRecruitChannelRespVO {
  id?: number // 招聘渠道编号
  systemFlag?: boolean // 是否系统内置
  status?: number // 状态
  name: string // 渠道名称
  sort: number // 显示顺序
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** HRM 招聘渠道新增/修改 Request VO */
export interface HrmRecruitChannelSaveReqVO {
  id?: number // 招聘渠道编号
  name: string // 渠道名称
  sort: number // 显示顺序
  remark?: string // 备注
}

/** 招聘渠道状态修改 VO */
export interface HrmRecruitChannelStatusReqVO {
  id: number // 招聘渠道编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 招聘渠道删除 VO */
export interface HrmRecruitChannelDeleteReqVO {
  id: number // 待删除招聘渠道编号
  transferChannelId: number // 承接招聘渠道编号
}

/** HRM 招聘渠道分页 Request VO */
export interface HrmRecruitChannelPageReqVO extends PageParam {
  name?: string // 渠道名称，模糊匹配
  status?: number // 状态
}

/** 查询招聘渠道分页 */
export const getRecruitChannelPage = async (params: HrmRecruitChannelPageReqVO) => {
  return await request.get<PageResult<HrmRecruitChannelRespVO>>({
    url: '/hrm/recruit/channel/page',
    params
  })
}

/** 查询招聘渠道详情 */
export const getRecruitChannel = async (id: number) => {
  return await request.get<HrmRecruitChannelRespVO>({ url: '/hrm/recruit/channel/get?id=' + id })
}

/** 查询招聘渠道精简列表 */
export const getSimpleRecruitChannelList = async () => {
  return await request.get<HrmRecruitChannelRespVO[]>({
    url: '/hrm/recruit/channel/simple-list'
  })
}

/** 新增招聘渠道 */
export const createRecruitChannel = async (data: HrmRecruitChannelSaveReqVO) => {
  return await request.post<number>({ url: '/hrm/recruit/channel/create', data })
}

/** 更新招聘渠道 */
export const updateRecruitChannel = async (data: HrmRecruitChannelSaveReqVO) => {
  return await request.put<boolean>({ url: '/hrm/recruit/channel/update', data })
}

/** 修改招聘渠道状态 */
export const updateRecruitChannelStatus = async (data: HrmRecruitChannelStatusReqVO) => {
  return await request.put<boolean>({ url: '/hrm/recruit/channel/update-status', data })
}

/** 删除招聘渠道 */
export const deleteRecruitChannel = async (data: HrmRecruitChannelDeleteReqVO) => {
  return await request.delete<boolean>({ url: '/hrm/recruit/channel/delete', data })
}
