import request from '@/config/axios'

/** 支付渠道创建 Request VO */
export interface PayChannelCreateReqVO {
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  feeRate: number // 渠道费率，单位：百分比
  appId: number // 应用编号
  code: string // 渠道编码，参见 PayChannelEnum 枚举
  config: string // 渠道配置的 json 字符串
}

/** 支付渠道更新 Request VO */
export interface PayChannelUpdateReqVO {
  id: number // 渠道编号
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  feeRate: number // 渠道费率，单位：百分比
  appId: number // 应用编号
  config: string // 渠道配置的json字符串
}

/** 支付渠道 Response VO */
export interface PayChannelRespVO {
  id: number // 渠道编号
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  feeRate: number // 渠道费率，单位：百分比
  appId: number // 应用编号
  code: string // 渠道编码，参见 PayChannelEnum 枚举
  config: string // 配置
  createTime: Date // 创建时间
}

/** 查询支付渠道 */
export const getChannel = async (appId: number, code: string) => {
  return await request.get<PayChannelRespVO>({ url: '/pay/channel/get', params: { appId, code } })
}

/** 新增支付渠道 */
export const createChannel = async (data: PayChannelCreateReqVO) => {
  return await request.post<number>({ url: '/pay/channel/create', data })
}

/** 更新支付渠道 */
export const updateChannel = async (data: PayChannelUpdateReqVO) => {
  return await request.put<boolean>({ url: '/pay/channel/update', data })
}

/** 删除支付渠道 */
export const deleteChannel = async (id: number) => {
  return await request.delete<boolean>({ url: '/pay/channel/delete?id=' + id })
}
