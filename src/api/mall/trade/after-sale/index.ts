import type {
  ProductPropertyValueDetailRespVO,
  TradeOrderItemRespVO,
  TradeOrderRespVO
} from '@/api/mall/trade/order'
import type { MemberUserRespVO } from '@/api/member/user'
import request from '@/config/axios'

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
export interface AfterSalePageItemRespVO {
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
  properties?: ProductPropertyValueDetailRespVO[] // 商品属性数组
  user?: MemberUserRespVO // 用户信息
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
  order?: TradeOrderRespVO // 订单基本信息
  orderItem?: TradeOrderItemRespVO // 订单项
  user?: MemberUserRespVO // 用户信息
  logs?: AfterSaleLogRespVO[] // 售后日志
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

/** 查询售后订单分页 */
export const getAfterSalePage = async (params: AfterSalePageReqVO) => {
  return await request.get<PageResult<AfterSalePageItemRespVO>>({
    url: '/trade/after-sale/page',
    params
  })
}

/** 查询售后订单详情 */
export const getAfterSaleDetail = async (id: number) => {
  return await request.get<AfterSaleDetailRespVO | null>({
    url: '/trade/after-sale/get-detail?id=' + id
  })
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
export const refuseAfterSale = async (params: AfterSaleRefuseReqVO) => {
  return await request.put<boolean>({ url: '/trade/after-sale/refuse', params })
}

/** 确认退款 */
export const refundAfterSale = async (id: number) => {
  return await request.put<boolean>({ url: '/trade/after-sale/refund?id=' + id })
}
