import request from '@/config/axios'
import type { ProductPropertyValueDetailRespVO } from '@/api/mall/trade/order'
import type { MemberUserRespVO } from '@/api/member/user'

/** 交易售后分页 Request VO */
export interface AfterSalePageReqVO extends PageParam {
  userId?: number // 用户编号
  no?: string // 售后流水号
  status?: number // 售后状态
  type?: number // 售后类型
  way?: number // 售后方式
  orderNo?: string // 订单编号
  spuName?: string // 商品 SPU 名称
  createTime?: string[] // 创建时间
}

/** 交易售后分页的每一条记录 Response VO */
export interface AfterSaleRespPageItemVO {
  no: string // 售后流水号
  status: number // 售后状态
  type: number // 售后类型
  way: number // 售后方式
  userId: number // 用户编号
  applyReason: string // 申请原因
  applyDescription?: string // 补充描述
  applyPicUrls?: string[] // 补充凭证图片
  orderId: number // 订单编号
  orderNo: string // 订单流水号
  orderItemId: number // 订单项编号
  spuId: number // 商品 SPU 编号
  spuName: string // 商品 SPU 名称
  skuId: number // 商品 SKU 编号
  picUrl?: string // 商品图片
  count: number // 购买数量
  auditTime?: Date // 审批时间
  auditUserId?: number // 审批人
  auditReason?: string // 审批备注
  refundPrice: number // 退款金额，单位：分
  payRefundId?: number // 支付退款编号
  refundTime?: Date // 退款时间
  logisticsId?: number // 退货物流公司编号
  logisticsNo?: string // 退货物流单号
  deliveryTime?: Date // 退货时间
  receiveTime?: Date // 收货时间
  receiveReason?: string // 收货备注
  id: number // 售后编号
  createTime: Date // 创建时间
  properties?: ProductPropertyValueDetailRespVO[]
  user?: MemberUserRespVO
}

/** 售后订单的详情 Response VO */
export interface AfterSaleDetailRespVO {
  no: string // 售后流水号
  status: number // 售后状态
  type: number // 售后类型
  way: number // 售后方式
  userId: number // 用户编号
  applyReason: string // 申请原因
  applyDescription?: string // 补充描述
  applyPicUrls?: string[] // 补充凭证图片
  orderId: number // 订单编号
  orderNo: string // 订单流水号
  orderItemId: number // 订单项编号
  spuId: number // 商品 SPU 编号
  spuName: string // 商品 SPU 名称
  skuId: number // 商品 SKU 编号
  picUrl?: string // 商品图片
  count: number // 购买数量
  auditTime?: Date // 审批时间
  auditUserId?: number // 审批人
  auditReason?: string // 审批备注
  refundPrice: number // 退款金额，单位：分
  payRefundId?: number // 支付退款编号
  refundTime?: Date // 退款时间
  logisticsId?: number // 退货物流公司编号
  logisticsNo?: string // 退货物流单号
  deliveryTime?: Date // 退货时间
  receiveTime?: Date // 收货时间
  receiveReason?: string // 收货备注
  id: number // 售后编号
  order?: TradeOrderBaseVO
  orderItem?: AfterSaleDetailOrderItemRespVO
  user?: MemberUserRespVO
  logs?: AfterSaleLogRespVO[]
}

/** TradeOrderBaseVO */
export interface TradeOrderBaseVO {
  id: number // 订单编号
  no: string // 订单流水号
  createTime: Date // 下单时间
  type: number // 订单类型
  terminal: number // 订单来源
  userId: number // 用户编号
  userIp: string // 用户 IP
  userRemark: string // 用户备注
  status: number // 订单状态
  productCount: number // 购买的商品数量
  finishTime?: Date // 订单完成时间
  cancelTime?: Date // 订单取消时间
  cancelType?: number // 取消类型
  remark?: string // 商家备注
  payOrderId: number // 支付订单编号
  payStatus: boolean // 是否已支付
  payTime?: Date // 付款时间
  payChannelCode: string // 支付渠道
  totalPrice: number // 商品原价（总）
  discountPrice: number // 订单优惠（总）
  deliveryPrice: number // 运费金额
  adjustPrice: number // 订单调价（总）
  payPrice: number // 应付金额（总）
  deliveryType?: number // 配送方式
  pickUpStoreId?: number // 自提门店
  pickUpVerifyCode?: number // 自提核销码
  deliveryTemplateId?: number // 配送模板编号
  logisticsId?: number // 发货物流公司编号
  logisticsNo?: string // 发货物流单号
  deliveryTime?: Date // 发货时间
  receiveTime?: Date // 收货时间
  receiverName: string // 收件人名称
  receiverMobile: string // 收件人手机
  receiverAreaId: number // 收件人地区编号
  receiverDetailAddress: string // 收件人详细地址
  afterSaleStatus?: number // 售后状态
  refundPrice: number // 退款金额
  couponId?: number // 优惠劵编号
  couponPrice: number // 优惠劵减免金额
  pointPrice: number // 积分抵扣的金额
  vipPrice: number // VIP 减免金额
  brokerageUserId?: number // 推广人编号
}

/** 交易订单的详情的订单项目 */
export interface AfterSaleDetailOrderItemRespVO {
  id: number // 编号
  userId: number // 用户编号
  orderId: number // 订单编号
  spuId: number // 商品 SPU 编号
  spuName: string // 商品 SPU 名称
  skuId: number // 商品 SKU 编号
  picUrl: string // 商品图片
  count: number // 购买数量
  price: number // 商品原价（单）
  discountPrice: number // 商品优惠（总）
  payPrice: number // 商品实付金额（总）
  orderPartPrice: number // 子订单分摊金额（总）
  orderDividePrice: number // 分摊后子订单实付金额（总）
  afterSaleStatus: number // 售后状态
  properties?: ProductPropertyValueDetailRespVO[]
}

/** 交易售后日志 Response VO */
export interface AfterSaleLogRespVO {
  id: number // 编号
  userId: number // 用户编号
  userType: number // 用户类型
  afterSaleId: number // 售后编号
  beforeStatus?: number // 售后状态（之前）
  afterStatus: number // 售后状态（之后）
  content: string // 操作明细
  createTime: Date // 创建时间
}

/** 交易售后拒绝 Request VO */
export interface AfterSaleDisagreeReqVO {
  id: number // 售后编号
  auditReason: string // 审批备注
}

/** 交易售后拒绝收货 Request VO */
export interface AfterSaleRefuseReqVO {
  id: number // 售后编号
  refuseMemo: string // 收货备注
}

/** 获得售后订单分页 */
export const getAfterSalePage = async (params: AfterSalePageReqVO) => {
  return await request.get<PageResult<AfterSaleRespPageItemVO[]>>({
    url: '/trade/after-sale/page',
    params
  })
}

/** 获得售后订单详情 */
export const getAfterSaleDetail = async (id: number) => {
  return await request.get<AfterSaleDetailRespVO>({ url: '/trade/after-sale/get-detail?id=' + id })
}

/** 同意售后 */
export const agreeAfterSale = async (id: number) => {
  return await request.put<boolean>({ url: '/trade/after-sale/agree?id=' + id })
}

/** 拒绝售后 */
export const disagreeAfterSale = async (data: AfterSaleDisagreeReqVO) => {
  return await request.put<boolean>({ url: '/trade/after-sale/disagree', data })
}

/** 确认收货 */
export const receiveAfterSale = async (id: number) => {
  return await request.put<boolean>({ url: '/trade/after-sale/receive?id=' + id })
}

/** 拒绝收货 */
export const refuseAfterSale = async (id: any) => {
  return await request.put<boolean>({ url: `/trade/after-sale/refuse?id=${id}` })
}

/** 确认退款 */
export const refundAfterSale = async (id: number) => {
  return await request.put<boolean>({ url: '/trade/after-sale/refund?id=' + id })
}
