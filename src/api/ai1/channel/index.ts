import request from '@/config/axios'

/** AI 消息渠道凭证配置：按渠道类型使用其中一部分字段 */
export interface AiChannelConfig {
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

/** AI 消息渠道分页 Request VO */
export interface AiChannelPageReqVO extends PageParam {
  name?: string // 渠道名称，模糊匹配
  type?: number // 渠道类型，参见 AiChannelTypeEnum 枚举
  status?: number // 状态，参见 CommonStatusEnum 枚举；【我的】分页不传
}

/** AI 消息渠道新增/修改 Request VO */
export interface AiChannelSaveReqVO {
  id?: number // 编号
  name: string // 渠道名称
  type?: number // 渠道类型，参见 AiChannelTypeEnum 枚举；创建后不能修改
  config: AiChannelConfig // 凭证配置
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** AI 消息渠道 Response VO */
export interface AiChannelRespVO {
  id: number // 编号
  name: string // 渠道名称
  type: number // 渠道类型，参见 AiChannelTypeEnum 枚举
  config?: AiChannelConfig // 凭证配置；分页查询不返回
  status: number // 状态，参见 CommonStatusEnum 枚举
  userId?: number // 所属用户编号
  userNickname?: string // 所属用户昵称；只有控制台查询返回
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** AI 消息渠道检测连接 Response VO */
export interface AiChannelCheckRespVO {
  success: boolean // 是否连通
  message: string // 检测信息
}

/** 查询【我的】消息渠道分页 */
export const getChannelMyPage = async (params: AiChannelPageReqVO) => {
  return await request.get<PageResult<AiChannelRespVO>>({ url: '/ai1/channel/my-page', params })
}

/** 查询【我的】消息渠道 */
export const getChannelMy = async (id: number) => {
  return await request.get<AiChannelRespVO | null>({ url: '/ai1/channel/get-my?id=' + id })
}

/** 新增【我的】消息渠道 */
export const createChannelMy = async (data: AiChannelSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/channel/create-my', data })
}

/** 更新【我的】消息渠道 */
export const updateChannelMy = async (data: AiChannelSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/channel/update-my', data })
}

/** 更新【我的】消息渠道状态 */
export const updateChannelStatusMy = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: '/ai1/channel/update-status-my',
    params: { id, status }
  })
}

/** 删除【我的】消息渠道 */
export const deleteChannelMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/channel/delete-my?id=' + id })
}

/** 检测【我的】消息渠道的连接：不保存检测结果 */
export const checkChannelMy = async (id: number) => {
  return await request.post<AiChannelCheckRespVO>({
    url: '/ai1/channel/check-my',
    params: { id },
    timeout: 30000
  })
}

/** 按表单里的凭证配置检测消息渠道连接：不保存 */
export const testChannel = async (data: AiChannelSaveReqVO) => {
  return await request.post<AiChannelCheckRespVO>({
    url: '/ai1/channel/test',
    data,
    timeout: 30000
  })
}

/** 查询可用的消息渠道精简列表：自己的、已启用的 */
export const getSimpleChannelList = async () => {
  return await request.get<AiChannelRespVO[]>({ url: '/ai1/channel/simple-list' })
}

/** 查询消息渠道分页（控制台） */
export const getChannelPage = async (params: AiChannelPageReqVO) => {
  return await request.get<PageResult<AiChannelRespVO>>({ url: '/ai1/channel/page', params })
}

/** 更新消息渠道状态（控制台） */
export const updateChannelStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: '/ai1/channel/update-status',
    params: { id, status }
  })
}
