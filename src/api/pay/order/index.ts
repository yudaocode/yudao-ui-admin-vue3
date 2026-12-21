import request from '@/config/axios'

/** 支付订单分页 Request VO */
export interface PayOrderPageReqVO extends PageParam {
  appId?: number // 应用编号
  channelCode?: string // 渠道编码，参见 PayChannelEnum 枚举
  merchantOrderId?: string // 商户订单编号
  channelOrderNo?: string // 渠道编号
  no?: string // 支付单号
  status?: number // 支付状态，参见 PayOrderStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 支付订单 Excel 导出 Request VO，参数和 PayOrderPageReqVO 是一致的 */
export interface PayOrderExportReqVO {
  appId?: number // 应用编号
  channelCode?: string // 渠道编码，参见 PayChannelEnum 枚举
  merchantOrderId?: string // 商户订单编号
  channelOrderNo?: string // 渠道编号
  no?: string // 支付单号
  status?: number // 支付状态，参见 PayOrderStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 支付订单 Response VO */
export interface PayOrderRespVO {
  id: number // 支付订单编号
  appId: number // 应用编号
  channelId?: number // 渠道编号
  channelCode?: string // 渠道编码，参见 PayChannelEnum 枚举
  merchantOrderId: string // 商户订单编号
  subject: string // 商品标题
  body: string // 商品描述
  notifyUrl: string // 异步通知地址
  price: number // 支付金额，单位：分
  channelFeeRate?: number // 渠道手续费，单位：百分比
  channelFeePrice?: number // 渠道手续金额，单位：分
  status: number // 支付状态，参见 PayOrderStatusEnum 枚举
  userIp: string // 用户 IP
  expireTime: Date // 订单失效时间
  successTime?: Date // 订单支付成功时间
  extensionId?: number // 支付成功的订单拓展单编号
  no?: string // 支付订单号
  refundPrice: number // 退款总金额，单位：分
  channelUserId?: string // 渠道用户编号
  channelOrderNo?: string // 渠道订单号
  createTime: Date // 创建时间
}

/** 支付订单分页 Response VO */
export interface PayOrderPageItemRespVO {
  id: number // 支付订单编号
  appId: number // 应用编号
  appName?: string // 应用名称
  channelId?: number // 渠道编号
  channelCode?: string // 渠道编码，参见 PayChannelEnum 枚举
  merchantOrderId: string // 商户订单编号
  subject: string // 商品标题
  body: string // 商品描述
  notifyUrl: string // 异步通知地址
  price: number // 支付金额，单位：分
  channelFeeRate?: number // 渠道手续费，单位：百分比
  channelFeePrice?: number // 渠道手续金额，单位：分
  status: number // 支付状态，参见 PayOrderStatusEnum 枚举
  userIp: string // 用户 IP
  expireTime: Date // 订单失效时间
  successTime?: Date // 订单支付成功时间
  extensionId?: number // 支付成功的订单拓展单编号
  no?: string // 支付订单号
  refundPrice: number // 退款总金额，单位：分
  channelUserId?: string // 渠道用户编号
  channelOrderNo?: string // 渠道订单号
  createTime: Date // 创建时间
}

/** 支付订单详细信息 Response VO */
export interface PayOrderDetailsRespVO {
  id: number // 支付订单编号
  appId: number // 应用编号
  appName: string // 应用名称
  channelId?: number // 渠道编号
  channelCode?: string // 渠道编码，参见 PayChannelEnum 枚举
  merchantOrderId: string // 商户订单编号
  subject: string // 商品标题
  body: string // 商品描述
  notifyUrl: string // 异步通知地址
  price: number // 支付金额，单位：分
  channelFeeRate?: number // 渠道手续费，单位：百分比
  channelFeePrice?: number // 渠道手续金额，单位：分
  status: number // 支付状态，参见 PayOrderStatusEnum 枚举
  userIp: string // 用户 IP
  expireTime: Date // 订单失效时间
  successTime?: Date // 订单支付成功时间
  extensionId?: number // 支付成功的订单拓展单编号
  no?: string // 支付订单号
  refundPrice: number // 退款总金额，单位：分
  channelUserId?: string // 渠道用户编号
  channelOrderNo?: string // 渠道订单号
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
  extension?: {
    no: string // 支付订单号
    channelNotifyData?: string // 支付异步通知的内容
  } // 支付订单扩展
}

/** 支付订单提交 Request VO */
export interface PayOrderSubmitReqVO {
  id: number // 支付单编号
  channelCode: string // 支付渠道，参见 PayChannelEnum 枚举
  channelExtras?: Record<string, string> // 支付渠道的额外参数，例如说，微信公众号需要传递 openid 参数
  displayMode?: string // 展示模式，参见 PayOrderDisplayModeEnum 枚举。不传递时，每个支付渠道使用默认的方式
  returnUrl?: string // 回跳地址
}

/** 支付订单提交 Response VO */
export interface PayOrderSubmitRespVO {
  status: number // 支付状态，参见 PayOrderStatusEnum 枚举
  displayMode: string // 展示模式，参见 PayOrderDisplayModeEnum 枚举
  displayContent: string // 展示内容
}

/** 查询支付订单分页 */
export const getOrderPage = async (params: PayOrderPageReqVO) => {
  return await request.get<PageResult<PayOrderPageItemRespVO>>({ url: '/pay/order/page', params })
}

/** 查询支付订单 */
export const getOrder = async (id: number, sync?: boolean) => {
  return await request.get<PayOrderRespVO>({ url: '/pay/order/get', params: { id, sync } })
}

/** 查询支付订单详情 */
export const getOrderDetail = async (id: number) => {
  return await request.get<PayOrderDetailsRespVO | null>({
    url: '/pay/order/get-detail?id=' + id
  })
}

/** 提交支付订单 */
export const submitOrder = async (data: PayOrderSubmitReqVO) => {
  return await request.post<PayOrderSubmitRespVO>({ url: '/pay/order/submit', data })
}

/** 导出支付订单 Excel */
export const exportOrder = async (params: PayOrderExportReqVO) => {
  return await request.download<Blob>({ url: '/pay/order/export-excel', params })
}
