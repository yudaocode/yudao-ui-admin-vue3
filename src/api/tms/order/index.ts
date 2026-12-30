import request from '@/config/axios'

/** TMS 运输订单新增/修改 Request VO */
export interface TmsOrderSaveReqVO {
  id?: number // 编号
  customerId: number // 货主客户编号
  transportMode: number // 业务模式，参见 TmsTransportModeEnum 枚举
  measureType: number // 主计量维度，参见 TmsMeasureTypeEnum 枚举
  sourceNo?: string // 外部/客户委托单号
  goodsType?: number // 货物类型，字典 tms_goods_type
  requirePickupTime?: Date // 要求提货时间
  requireDeliveryTime?: Date // 要求送达时间
  requireVehicleType?: number // 要求车型，字典 tms_vehicle_type
  senderName: string // 发货单位/人快照
  senderContact?: string // 发货联系人
  senderMobile: string // 发货联系电话
  senderAreaId: number // 发货省市区编号
  senderAddress: string // 发货详细地址
  receiverName: string // 收货单位/人快照
  receiverContact?: string // 收货联系人
  receiverMobile: string // 收货联系电话
  receiverAreaId: number // 收货省市区编号
  receiverAddress: string // 收货详细地址
  settlementMethod?: number // 结算方式，参见 TmsSettlementMethodEnum 枚举
  priceAgreementId?: number // 命中应收价格协议编号快照
  receivableAmount?: number // 计划应收，单位：分
  customerRemark?: string // 货主可见备注
  remark?: string // 内部备注
  items: TmsOrderItemSaveReqVO[] // 货物明细
}

/** TMS 受理货主自建订单 Request VO */
export interface TmsOrderAcceptReqVO {
  id: number // 编号
  priceAgreementId?: number // 命中应收价格协议编号快照
  receivableAmount?: number // 计划应收，单位：分
}

/** TMS 取消订单或结清余量 Request VO */
export interface TmsOrderCancelReqVO {
  id: number // 编号
  cancelReason: string // 取消或结清余量原因
}

/** TMS 货主授信使用情况 Response VO */
export interface TmsOrderCustomerCreditRespVO {
  creditLimit?: number // 授信额度，单位：分；空为不控制
  usedAmount: number // 未结清应收，单位：分
  exceeded: boolean // 是否超额，超额只预警
}

/** TMS 运输订单详情 Response VO */
export interface TmsOrderDetailRespVO extends TmsOrderRespVO {
  items: TmsOrderDetailItemRespVO[] // 货物明细
  trips: TmsOrderDetailTripRespVO[] // 关联派车单
  exceptions: TmsOrderDetailExceptionItemRespVO[] // 关联异常
  priceAgreementNo?: string // 命中协议单号
  profitVisible?: boolean // 是否可查看毛利
  profit?: TmsOrderDetailProfitRespVO // 单票毛利
}

/** TMS 运输订单分页 Request VO */
export interface TmsOrderPageReqVO extends PageParam {
  orderNo?: string // 订单号或外部单号
  customerId?: number // 货主客户编号
  transportMode?: number // 业务模式，参见 TmsTransportModeEnum 枚举
  status?: number // 执行状态，参见 TmsOrderStatusEnum 枚举
  settlementStatus?: number // 应收结算状态，参见 TmsSettlementStatusEnum 枚举
  createTime?: string[] // 创建时间
  ids?: number[] // 订单编号数组
}

/** TMS 运输订单 Response VO */
export interface TmsOrderRespVO {
  id: number // 编号
  no: string // 运输订单号
  transportMode: number // 业务模式，参见 TmsTransportModeEnum 枚举
  sourceType: number // 来源，参见 TmsOrderSourceTypeEnum 枚举
  sourceNo?: string // 外部/客户委托单号
  customerId: number // 货主客户编号
  customerName: string // 货主名称快照
  goodsType?: number // 货物类型，字典 tms_goods_type
  requirePickupTime?: Date // 要求提货时间
  requireDeliveryTime?: Date // 要求送达时间
  requireVehicleType?: number // 要求车型，字典 tms_vehicle_type
  customerRemark?: string // 货主可见备注
  remark?: string // 内部备注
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
  measureType: number // 主计量维度，参见 TmsMeasureTypeEnum 枚举
  plannedCount: number // 原计划总件数快照
  plannedWeight: number // 原计划总重量快照
  plannedVolume: number // 原计划总体积快照
  plannedMeasure: number // 当前有效计划主计量
  dispatchedMeasure: number // 已派主计量
  priceAgreementId?: number // 命中应收价格协议编号快照
  receivableAmount: number // 计划应收估价，单位：分
  settlementMethod: number // 结算方式，参见 TmsSettlementMethodEnum 枚举
  settlementStatus: number // 应收结算状态，参见 TmsSettlementStatusEnum 枚举
  status: number // 执行状态，参见 TmsOrderStatusEnum 枚举
  cancelReason?: string // 取消或结清余量原因
  createTime: Date // 创建时间
}

/** TMS 订单导入结果 Response VO */
export interface TmsOrderImportRespVO {
  successOrderCount: number // 成功订单数
  successRowCount: number // 成功货物行数
  skipOrderCount: number // 跳过订单数
  failureReasons: Record<number, string> // 失败原因，key为行号
}

/** TMS 运输订单货物明细 Request VO */
export interface TmsOrderItemSaveReqVO {
  id?: number // 编号
  goodsCode?: string // 外部物料编码
  goodsName: string // 货物名称
  goodsStandard?: string // 规格型号
  packageType?: string // 包装方式
  count: number // 件数
  weight: number // 重量
  volume: number // 体积
  amount?: number // 行金额，单位：分
}

/** TMS 运输订单货物明细 Response VO */
export interface TmsOrderDetailItemRespVO {
  id?: number // 编号
  goodsCode?: string // 外部物料编码
  goodsName: string // 货物名称
  goodsStandard?: string // 规格型号
  packageType?: string // 包装方式
  count: number // 件数
  weight: number // 重量
  volume: number // 体积
  amount?: number // 行金额，单位：分
}

/** TMS 订单关联派车单 Response VO */
export interface TmsOrderDetailTripRespVO {
  tripId: number // 派车单编号
  no: string // 派车单号
  status: number // 状态，参见 TmsTripStatusEnum 枚举
  carrierName?: string // 承运商名称
  vehicleNo: string // 主车车牌快照
  driverName: string // 司机姓名快照
  loadedMeasure?: number // 本车实装量
  allocatedCost?: number // 分摊成本，单位：分
  receiptStatus?: number // 回单状态，参见 TmsReceiptStatusEnum 枚举
  planDepartTime: Date // 计划发车时间
}

/** TMS 订单关联异常 Response VO */
export interface TmsOrderDetailExceptionItemRespVO {
  id: number // 编号
  no: string // 异常单号
  type: number // 异常类型，参见 TmsExceptionTypeEnum 枚举
  status: number // 状态，参见 TmsExceptionStatusEnum 枚举
  occurTime: Date // 发生时间
  description: string // 异常描述
  liableType?: number // 责任方类型，参见 TmsExceptionLiableTypeEnum 枚举
}

/** TMS 单票毛利 Response VO */
export interface TmsOrderDetailProfitRespVO {
  receivableAmount: number // 订单应收，单位：分
  directCost: number // 直属应付，单位：分
  allocatedCost: number // 分摊成本，单位：分
  profit: number // 单票毛利，单位：分
}

/** 新增运输订单 */
export const createOrder = async (data: TmsOrderSaveReqVO) => {
  return await request.post<number>({ url: '/tms/order/create', data })
}

/** 更新运输订单 */
export const updateOrder = async (data: TmsOrderSaveReqVO) => {
  return await request.put<boolean>({ url: '/tms/order/update', data })
}

/** 受理货主自建订单 */
export const acceptOrder = async (data: TmsOrderAcceptReqVO) => {
  return await request.put<boolean>({ url: '/tms/order/accept', data })
}

/** 取消运输订单 */
export const cancelOrder = async (data: TmsOrderCancelReqVO) => {
  return await request.put<boolean>({ url: '/tms/order/cancel', data })
}

/** 删除运输订单 */
export const deleteOrder = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/order/delete', params: { id } })
}

/** 查询货主授信使用情况 */
export const getCustomerCredit = async (customerId: number) => {
  return await request.get<TmsOrderCustomerCreditRespVO>({
    url: '/tms/order/get-customer-credit',
    params: { customerId }
  })
}

/** 查询运输订单 */
export const getOrder = async (id: number) => {
  return await request.get<TmsOrderDetailRespVO | null>({ url: '/tms/order/get', params: { id } })
}

/** 查询运输订单分页 */
export const getOrderPage = async (params: TmsOrderPageReqVO) => {
  return await request.get<PageResult<TmsOrderRespVO>>({ url: '/tms/order/page', params })
}

/** 查询各状态的运输订单数量 */
export const getOrderStatusCount = async (params: TmsOrderPageReqVO) => {
  return await request.get<Record<number, number>>({ url: '/tms/order/get-status-count', params })
}

/** 导出运输订单 Excel */
export const exportOrder = async (params: TmsOrderPageReqVO) => {
  return await request.download<Blob>({ url: '/tms/order/export-excel', params })
}

/** 查询运输订单的导入模板 */
export const getImportTemplate = async () => {
  return await request.download<Blob>({ url: '/tms/order/get-import-template' })
}

/** 导入运输订单 */
export const importOrder = async (file: File) => {
  return await request.upload<{ data: TmsOrderImportRespVO }>({
    url: '/tms/order/import',
    data: { file }
  })
}

/** 查询异常上报可选订单精简列表 */
export const getExceptionOrderSimpleList = async (orderNo?: string, id?: number) => {
  return await request.get<TmsOrderRespVO[]>({
    url: '/tms/order/exception-simple-list',
    params: { orderNo, id }
  })
}
