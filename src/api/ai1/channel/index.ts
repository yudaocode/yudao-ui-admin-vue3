import request from '@/config/axios'

/** AI 消息渠道的凭证配置：按渠道类型使用其中一部分字段 */
export interface ChannelConfig {
  webhookUrl?: string // 群机器人 Webhook 地址（飞书、钉钉、企业微信）
  secret?: string // 加签密钥（飞书、钉钉）
  host?: string // SMTP 主机
  port?: number // SMTP 端口
  username?: string // SMTP 账号
  password?: string // SMTP 密码、授权码
  sslEnable?: boolean // 是否开启 SSL
  from?: string // 发件人邮箱；为空时使用 SMTP 账号
  receivers?: string[] // 收件人邮箱
}

/** AI 消息渠道信息 */
export interface Channel {
  id?: number // 编号
  name: string // 渠道名称
  type?: number // 渠道类型，参见 AiChannelTypeEnum；创建后不能修改
  config: ChannelConfig // 凭证配置；分页查询不返回
  status: number // 状态
  userId?: number // 所属用户编号
  userNickname?: string // 所属用户昵称；只有控制台查询返回
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** AI 消息渠道检测连接的结果 */
export interface ChannelCheckResult {
  success: boolean // 是否连通
  message: string // 检测信息
}

// AI 消息渠道 API
export const ChannelApi = {
  // 查询【我的】消息渠道分页
  getChannelMyPage: async (params: any) => {
    return await request.get({ url: `/ai1/channel/my-page`, params })
  },

  // 查询【我的】消息渠道详情
  getChannelMy: async (id: number): Promise<Channel | null> => {
    return await request.get({ url: `/ai1/channel/get-my?id=` + id })
  },

  // 新增【我的】消息渠道
  createChannelMy: async (data: Channel) => {
    return await request.post({ url: `/ai1/channel/create-my`, data })
  },

  // 修改【我的】消息渠道
  updateChannelMy: async (data: Channel) => {
    return await request.put({ url: `/ai1/channel/update-my`, data })
  },

  // 启用、停用【我的】消息渠道
  updateChannelStatusMy: async (id: number, status: number) => {
    return await request.put({ url: `/ai1/channel/update-status-my`, params: { id, status } })
  },

  // 删除【我的】消息渠道
  deleteChannelMy: async (id: number) => {
    return await request.delete({ url: `/ai1/channel/delete-my?id=` + id })
  },

  // 检测【我的】消息渠道的连接，不保存检测结果
  checkChannelMy: async (id: number): Promise<ChannelCheckResult> => {
    return await request.post({ url: `/ai1/channel/check-my`, params: { id }, timeout: 30000 })
  },

  // 按表单里的凭证配置检测连接，不保存
  testChannel: async (data: Channel): Promise<ChannelCheckResult> => {
    return await request.post({ url: `/ai1/channel/test`, data, timeout: 30000 })
  },

  // 查询可用的消息渠道精简列表：自己的、已启用的
  getChannelSimpleList: async (): Promise<Channel[]> => {
    return await request.get({ url: `/ai1/channel/simple-list` })
  },

  // 查询消息渠道分页（控制台）
  getChannelPage: async (params: any) => {
    return await request.get({ url: `/ai1/channel/page`, params })
  },

  // 启用、停用消息渠道（控制台）
  updateChannelStatus: async (id: number, status: number) => {
    return await request.put({ url: `/ai1/channel/update-status`, params: { id, status } })
  }
}
