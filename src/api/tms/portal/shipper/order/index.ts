import request from '@/config/axios'

/** TMS 货主端常用地址 Response VO */
export interface ShipperPortalAddressRespVO {
  id: number // 编号
  addressType: number // 类型，字典 tms_customer_address_type
  siteName?: string // 装卸点名称
  contactName: string // 联系人
  contactMobile: string // 联系手机
  areaId: number // 区县编号
  areaName?: string // 地区名称
  address: string // 详细地址
  defaultStatus: boolean // 是否默认
}

/** TMS 货主端托运订单分页 Request VO */
export interface ShipperPortalOrderPageReqVO extends PageParam {
  keyword?: string // 订单号或委托单号
  consigneeName?: string // 收货方
  statuses?: number[] // 订单状态数组，参见 TmsOrderStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** TMS 货主端托运订单分页 Response VO */
export interface ShipperPortalOrderPageRespVO {
  id: number // 订单编号
  orderNo: string // 订单号
  customerOrderNo?: string // 委托单号
  customerName: string // 货主名称
  status: number // 订单状态，参见 TmsOrderStatusEnum 枚举
  originCity?: string // 始发城市
  destinationCity?: string // 目的城市
  consigneeName?: string // 收货方
  goodsName?: string // 货物名称
  totalCount: number // 总件数
  totalWeight: number // 总重量，单位：吨
  totalVolume: number // 总体积，单位：方
  createTime: Date // 创建时间
}

/** TMS 货主端托运订单 Response VO */
export interface ShipperPortalOrderRespVO extends ShipperPortalOrderPageRespVO {
  transportMode?: number // 业务模式，参见 TmsTransportModeEnum 枚举
  goodsType?: number // 货物类型，字典 tms_goods_type
  senderName: string // 发货单位/人快照
  senderContact?: string // 发货联系人
  senderMobile: string // 发货联系电话
  senderAreaId?: number // 发货省市区编号
  senderAreaName?: string // 发货省市区名称
  senderAddress: string // 发货详细地址
  receiverName: string // 收货单位/人快照
  receiverContact?: string // 收货联系人
  receiverMobile: string // 收货联系电话
  receiverAreaId?: number // 收货省市区编号
  receiverAreaName?: string // 收货省市区名称
  receiverAddress: string // 收货详细地址
  requirePickupTime?: Date // 要求提货时间
  requireDeliveryTime?: Date // 要求送达时间
  goods: ShipperPortalOrderGoodsRespVO[] // 货物明细
  declaredValue?: number // 声明货值，单位：分
  customerRemark?: string // 货主可见备注
  loadedCount: number // 已配载批次数
  signedCount: number // 已签收批次数
}

/** TMS 货主端自助下单 Request VO */
export interface ShipperPortalOrderSaveReqVO {
  id?: number // 编号
  customerOrderNo?: string // 委托单号
  transportMode?: number // 业务模式，参见 TmsTransportModeEnum 枚举
  goodsType?: number // 货物类型，字典 tms_goods_type
  senderAddressId?: number // 发货地址编号，与手填地址二选一
  senderName?: string // 发货单位/人快照
  senderContact?: string // 发货联系人
  senderMobile?: string // 发货联系电话
  senderAreaId?: number // 发货省市区编号
  senderAddress?: string // 发货详细地址
  receiverAddressId?: number // 收货地址编号，与手填地址二选一
  receiverName?: string // 收货单位/人快照
  receiverContact?: string // 收货联系人
  receiverMobile?: string // 收货联系电话
  receiverAreaId?: number // 收货省市区编号
  receiverAddress?: string // 收货详细地址
  requirePickupTime?: Date // 要求提货时间
  requireDeliveryTime?: Date // 要求送达时间
  goods: ShipperPortalOrderGoodsSaveReqVO[] // 货物明细
  declaredValue?: number // 声明货值，单位：分
  customerRemark?: string // 货主可见备注
}

/** TMS 货主端取消订单 Request VO */
export interface ShipperPortalOrderCancelReqVO {
  id: number // 订单编号
  reason: string // 取消原因
}

/** TMS 货主端货物明细 Response VO */
export interface ShipperPortalOrderGoodsRespVO {
  goodsName: string // 货物名称
  goodsStandard?: string // 规格型号
  packageType?: string // 包装方式
  count: number // 件数
  weight: number // 重量，单位：吨
  volume: number // 体积，单位：方
}

/** TMS 货主端货物明细 Request VO */
export interface ShipperPortalOrderGoodsSaveReqVO {
  goodsName: string // 货物名称
  goodsStandard?: string // 规格型号
  packageType?: string // 包装方式
  count: number // 件数
  weight: number // 重量
  volume: number // 体积
}

/** 查询常用地址列表 */
export const getAddressSimpleList = async () => {
  return await request.get<ShipperPortalAddressRespVO[]>({
    url: '/tms/portal/shipper/order/address-simple-list'
  })
}

/** 查询托运订单分页 */
export const getOrderPage = async (params: ShipperPortalOrderPageReqVO) => {
  return await request.get<PageResult<ShipperPortalOrderPageRespVO>>({
    url: '/tms/portal/shipper/order/page',
    params
  })
}

/** 查询托运订单 */
export const getOrder = async (id: number) => {
  return await request.get<ShipperPortalOrderRespVO | null>({
    url: '/tms/portal/shipper/order/get',
    params: { id }
  })
}

/** 新增托运订单 */
export const createOrder = async (data: ShipperPortalOrderSaveReqVO) => {
  return await request.post<number>({ url: '/tms/portal/shipper/order/create', data })
}

/** 更新托运订单 */
export const updateOrder = async (data: ShipperPortalOrderSaveReqVO) => {
  return await request.put<boolean>({ url: '/tms/portal/shipper/order/update', data })
}

/** 取消托运订单 */
export const cancelOrder = async (data: ShipperPortalOrderCancelReqVO) => {
  return await request.put<boolean>({ url: '/tms/portal/shipper/order/cancel', data })
}
