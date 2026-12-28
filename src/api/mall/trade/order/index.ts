import type { MemberUserRespVO } from '@/api/member/user'
import request from '@/config/axios'

/** 交易订单的分页 Request VO */
export interface TradeOrderPageReqVO extends PageParam {
  no?: string // 订单号
  userId?: number // 用户编号
  userNickname?: string // 用户昵称
  userMobile?: string // 用户手机号
  deliveryType?: number // 配送方式
  logisticsId?: number // 发货物流公司编号
  pickUpStoreIds?: number[] // 自提门店编号
  pickUpVerifyCode?: string // 自提核销码
  type?: number // 订单类型
  status?: number // 订单状态
  payChannelCode?: string // 支付渠道
  createTime?: string[] // 创建时间
  terminal?: number // 订单来源
}

/** 交易订单的分页项 Response VO */
export interface TradeOrderPageItemRespVO {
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
  couponId?: number // 优惠券编号
  couponPrice: number // 优惠券减免金额
  pointPrice: number // 积分抵扣的金额
  vipPrice: number // VIP 减免金额
  brokerageUserId?: number // 推广人编号
  receiverAreaName: string // 收件人地区名字
  items: TradeOrderItemRespVO[] // 订单项列表
  user: MemberUserRespVO // 用户信息
  brokerageUser?: MemberUserRespVO // 推广人信息
}

/** 交易订单项 Response VO */
export interface TradeOrderItemRespVO {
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
  properties: ProductPropertyValueDetailRespVO[] // 属性列表
}

/** 商品属性值的明细 Response VO */
export interface ProductPropertyValueDetailRespVO {
  propertyId: number // 属性的编号
  propertyName: string // 属性的名称
  valueId: number // 属性值的编号
  valueName: string // 属性值的名称
}

/** 交易订单统计 Response VO */
export interface TradeOrderSummaryRespVO {
  orderCount: number // 订单数量
  orderPayPrice: number // 订单金额
  afterSaleCount: number // 退款单数
  afterSalePrice: number // 退款金额
}

/** 交易订单的详情 Response VO */
export interface TradeOrderDetailRespVO {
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
  couponId?: number // 优惠券编号
  couponPrice: number // 优惠券减免金额
  pointPrice: number // 积分抵扣的金额
  vipPrice: number // VIP 减免金额
  brokerageUserId?: number // 推广人编号
  items?: TradeOrderItemRespVO[] // 订单项列表
  user?: MemberUserRespVO // 下单用户信息
  brokerageUser?: MemberUserRespVO // 推广用户信息
  logs?: TradeOrderDetailOrderLogRespVO[] // 操作日志列表
  receiverAreaName: string // 收件人地区名字
}

/** 交易订单的操作日志 */
export interface TradeOrderDetailOrderLogRespVO {
  content: string // 操作详情
  createTime: Date // 创建时间
  userType: number // 用户类型
}

/** 交易订单 Response VO */
export interface TradeOrderRespVO {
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
  couponId?: number // 优惠券编号
  couponPrice: number // 优惠券减免金额
  pointPrice: number // 积分抵扣的金额
  vipPrice: number // VIP 减免金额
  brokerageUserId?: number // 推广人编号
}

/** 订单发货 Request VO */
export interface TradeOrderDeliveryReqVO {
  id: number // 订单编号
  logisticsId: number // 发货物流公司编号
  logisticsNo?: string // 发货物流单号
}

/** 订单备注 Request VO */
export interface TradeOrderRemarkReqVO {
  id: number // 订单编号
  remark: string // 商家备注
}

/** 订单改价 Request VO */
export interface TradeOrderUpdatePriceReqVO {
  id: number // 订单编号
  adjustPrice: number // 订单调价，单位：分。正数，加价；负数，减价
}

/** 订单修改地址 Request VO */
export interface TradeOrderUpdateAddressReqVO {
  id: number // 订单编号
  receiverName: string // 收件人名称
  receiverMobile: string // 收件人手机
  receiverAreaId: number // 收件人地区编号
  receiverDetailAddress: string // 收件人详细地址
}

/** 查询交易订单分页 */
export const getOrderPage = async (params: TradeOrderPageReqVO) => {
  return await request.get<PageResult<TradeOrderPageItemRespVO>>({
    url: '/trade/order/page',
    params
  })
}

/** 查询交易订单统计 */
export const getOrderSummary = async (params: TradeOrderPageReqVO) => {
  return await request.get<TradeOrderSummaryRespVO>({ url: '/trade/order/get-summary', params })
}

/** 查询交易订单详情 */
export const getOrderDetail = async (id: number) => {
  return await request.get<TradeOrderDetailRespVO | null>({
    url: '/trade/order/get-detail?id=' + id
  })
}

/** 查询交易订单的物流轨迹列表 */
export const getOrderExpressTrackList = async (id: number) => {
  return await request.get<any[]>({ url: '/trade/order/get-express-track-list?id=' + id })
}

/** 订单发货 */
export const deliveryOrder = async (data: TradeOrderDeliveryReqVO) => {
  return await request.put<boolean>({ url: '/trade/order/delivery', data })
}

/** 更新订单备注 */
export const updateOrderRemark = async (data: TradeOrderRemarkReqVO) => {
  return await request.put<boolean>({ url: '/trade/order/update-remark', data })
}

/** 订单调价 */
export const updateOrderPrice = async (data: TradeOrderUpdatePriceReqVO) => {
  return await request.put<boolean>({ url: '/trade/order/update-price', data })
}

/** 更新订单收货地址 */
export const updateOrderAddress = async (data: TradeOrderUpdateAddressReqVO) => {
  return await request.put<boolean>({ url: '/trade/order/update-address', data })
}

/** 按编号核销订单 */
export const pickUpOrderById = async (id: number) => {
  return await request.put<boolean>({ url: '/trade/order/pick-up-by-id?id=' + id })
}

/** 按核销码核销订单 */
export const pickUpOrderByVerifyCode = async (pickUpVerifyCode: string) => {
  return await request.put<boolean>({
    url: `/trade/order/pick-up-by-verify-code`,
    params: { pickUpVerifyCode }
  })
}

/** 查询核销码对应的订单 */
export const getOrderByPickUpVerifyCode = async (pickUpVerifyCode: string) => {
  return await request.get<TradeOrderDetailRespVO>({
    url: `/trade/order/get-by-pick-up-verify-code`,
    params: { pickUpVerifyCode }
  })
}
