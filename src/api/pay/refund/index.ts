import request from '@/config/axios'

/** 退款订单分页 Request VO */
export interface PayRefundPageReqVO extends PageParam {
  appId?: number // 应用编号
  channelCode?: string // 渠道编码，参见 PayChannelEnum 枚举
  merchantOrderId?: string // 商户支付单号
  merchantRefundId?: string // 商户退款单号
  channelOrderNo?: string // 渠道支付单号
  channelRefundNo?: string // 渠道退款单号
  status?: number // 退款状态，参见 PayRefundStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 退款订单 Excel 导出 Request VO，参数和 PayRefundPageReqVO 是一致的 */
export interface PayRefundExportReqVO {
  appId?: number // 应用编号
  channelCode?: string // 渠道编码，参见 PayChannelEnum 枚举
  merchantOrderId?: string // 商户支付单号
  merchantRefundId?: string // 商户退款单号
  channelOrderNo?: string // 渠道支付单号
  channelRefundNo?: string // 渠道退款单号
  status?: number // 退款状态，参见 PayRefundStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 退款订单分页查询 Response VO */
export interface PayRefundPageItemRespVO {
  id: number // 支付退款编号
  no: string // 外部退款号
  appId: number // 应用编号
  appName: string // 应用名称
  channelId: number // 渠道编号
  channelCode: string // 渠道编码，参见 PayChannelEnum 枚举
  orderId: number // 订单编号
  merchantOrderId: string // 商户订单编号
  merchantRefundId: string // 商户退款订单号
  notifyUrl: string // 异步通知地址
  status: number // 退款状态，参见 PayRefundStatusEnum 枚举
  payPrice: number // 支付金额
  refundPrice: number // 退款金额，单位分
  reason: string // 退款原因
  userIp: string // 用户 IP
  channelOrderNo: string // 渠道订单号
  channelRefundNo?: string // 渠道退款单号
  successTime?: Date // 退款成功时间
  channelErrorCode?: string // 调用渠道的错误码
  channelErrorMsg?: string // 调用渠道的错误提示
  channelNotifyData?: string // 支付渠道的额外参数
  createTime: Date // 创建时间
}

/** 退款订单详情 Response VO */
export interface PayRefundDetailsRespVO {
  id: number // 支付退款编号
  no: string // 外部退款号
  appId: number // 应用编号
  appName: string // 应用名称
  channelId: number // 渠道编号
  channelCode: string // 渠道编码，参见 PayChannelEnum 枚举
  orderId: number // 订单编号
  merchantOrderId: string // 商户订单编号
  merchantRefundId: string // 商户退款订单号
  notifyUrl: string // 异步通知地址
  status: number // 退款状态，参见 PayRefundStatusEnum 枚举
  payPrice: number // 支付金额
  refundPrice: number // 退款金额，单位分
  reason: string // 退款原因
  userIp: string // 用户 IP
  channelOrderNo: string // 渠道订单号
  channelRefundNo?: string // 渠道退款单号
  successTime?: Date // 退款成功时间
  channelErrorCode?: string // 调用渠道的错误码
  channelErrorMsg?: string // 调用渠道的错误提示
  channelNotifyData?: string // 支付渠道的额外参数
  order?: {
    subject: string // 商品标题
  } // 支付订单（后端详情接口当前未填充）
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 查询退款订单分页 */
export const getRefundPage = async (params: PayRefundPageReqVO) => {
  return await request.get<PageResult<PayRefundPageItemRespVO>>({
    url: '/pay/refund/page',
    params
  })
}

/** 查询退款订单 */
export const getRefund = async (id: number) => {
  return await request.get<PayRefundDetailsRespVO>({ url: '/pay/refund/get?id=' + id })
}

/** 导出退款订单 Excel */
export const exportRefund = async (params: PayRefundExportReqVO) => {
  return await request.download<Blob>({ url: '/pay/refund/export-excel', params })
}
