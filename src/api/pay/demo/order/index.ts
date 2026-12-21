import request from '@/config/axios'

/** 示例订单创建 Request VO */
export interface PayDemoOrderCreateReqVO {
  spuId: number // 商品编号
}

/** 示例订单 Response VO */
export interface PayDemoOrderRespVO {
  id: number // 订单编号
  userId: number // 用户编号
  spuId: number // 商品编号
  spuName?: string // 商家备注
  price: number // 价格，单位：分
  payStatus: boolean // 是否已支付
  payOrderId?: number // 支付订单编号
  payTime?: Date // 订单支付时间
  payChannelCode?: string // 支付渠道，参见 PayChannelEnum 枚举
  payRefundId?: number // 支付退款编号
  refundPrice: number // 退款金额，单位：分
  refundTime?: Date // 退款时间
  createTime: Date // 创建时间
}

/** 新增示例订单 */
export const createDemoOrder = async (data: PayDemoOrderCreateReqVO) => {
  return await request.post<number>({ url: '/pay/demo-order/create', data })
}

/** 查询示例订单分页 */
export const getDemoOrderPage = async (params: PageParam) => {
  return await request.get<PageResult<PayDemoOrderRespVO>>({
    url: '/pay/demo-order/page',
    params
  })
}

/** 发起示例订单的退款 */
export const refundDemoOrder = async (id: number) => {
  return await request.put<boolean>({ url: '/pay/demo-order/refund?id=' + id })
}
