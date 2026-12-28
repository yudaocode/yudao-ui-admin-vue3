import request from '@/config/axios'

/** 优惠券分页 Request VO */
export interface CouponPageReqVO extends PageParam {
  templateId?: number // 优惠券模板编号
  status?: number // 优惠码状态
  createTime?: string[] // 创建时间
  nickname?: string // 用户昵称
  userIds?: number[] // 用户编号
}

/** 优惠券分页的每一项 Response VO */
export interface CouponPageItemRespVO {
  templateId: number // 优惠券模板编号
  name: string // 优惠券名
  status: number // 优惠码状态
  userId: number // 用户编号
  takeType: number // 领取方式
  usePrice: number // 是否设置满多少金额可用
  validStartTime?: Date // 固定日期 - 生效开始时间
  validEndTime?: Date // 固定日期 - 生效结束时间
  productScope: number // 商品范围
  productScopeValues?: number[] // 商品范围编号的数组
  discountType: number // 优惠类型
  discountPercent?: number // 折扣百分比
  discountPrice?: number // 优惠金额，单位：分
  discountLimitPrice?: number // 折扣上限
  useOrderId?: number // 使用订单号
  useTime?: Date // 使用时间
  id: number // 优惠券编号
  createTime: Date // 创建时间
  nickname?: string // 用户昵称
}

/** 优惠券发放 Request VO */
export interface CouponSendReqVO {
  templateId: number // 优惠券模板编号
  userIds: number[] // 用户编号列表
}

/** 回收优惠券 */
export const deleteCoupon = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/coupon/delete?id=' + id })
}

/** 查询优惠券分页 */
export const getCouponPage = async (params: CouponPageReqVO) => {
  return await request.get<PageResult<CouponPageItemRespVO>>({
    url: '/promotion/coupon/page',
    params
  })
}

/** 发送优惠券 */
export const sendCoupon = async (data: CouponSendReqVO) => {
  return await request.post<boolean>({ url: '/promotion/coupon/send', data })
}
