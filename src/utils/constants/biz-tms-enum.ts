/** TMS 结算方式枚举 */
export const TmsSettlementMethodEnum = {
  CASH: 1, // 现结
  COLLECT: 2, // 到付
  MONTHLY: 3, // 月结
  RECEIPT: 4 // 回单付
} as const

/** TMS 往来方类型枚举 */
export const TmsPartyTypeEnum = {
  CUSTOMER: 1, // 货主
  CARRIER: 2, // 承运商
  DRIVER: 3 // 司机
} as const

/** TMS 证照归属类型枚举 */
export const TmsCertOwnerTypeEnum = {
  CARRIER: 1, // 承运商
  VEHICLE: 2, // 车辆
  DRIVER: 3 // 司机
} as const

/** TMS 证照状态枚举 */
export const TmsCertStateEnum = {
  NORMAL: 0, // 正常
  EXPIRING: 10, // 临期
  EXPIRED: 20, // 已过期
  MISSING: 30 // 未录入
} as const

/** TMS 车辆类别枚举 */
export const TmsVehicleCategoryEnum = {
  MAIN: 1, // 主车
  TRAILER: 2 // 挂车
} as const

/** TMS 车型枚举 */
export const TmsVehicleTypeEnum = {
  TRACTOR: 1, // 牵引车
  HIGH_RAIL: 2, // 高栏车
  VAN: 3, // 厢式车
  FLATBED: 4, // 平板车
  REEFER: 5, // 冷藏车
  DUMP: 6, // 自卸车
  TANKER: 7, // 罐式车
  OTHER: 9 // 其他
} as const

/** TMS 运力归属枚举 */
export const TmsOwnershipTypeEnum = {
  SELF: 1, // 自有
  OUTSOURCE: 2 // 外协
} as const

/** TMS 司机账号状态枚举 */
export const TmsDriverAccountStateEnum = {
  UNBOUND: 0, // 未开通
  ENABLED: 1, // 已开通
  DISABLED: 2 // 已停用
} as const

export const TmsDriverAccountStateOptions = [
  { label: '未开通', value: TmsDriverAccountStateEnum.UNBOUND, type: 'info' },
  { label: '已开通', value: TmsDriverAccountStateEnum.ENABLED, type: 'success' },
  { label: '已停用', value: TmsDriverAccountStateEnum.DISABLED, type: 'warning' }
] as const // TMS 司机账号状态选项

export const ADDRESS_TYPE_LOAD = 1 // 装货地址，字典 tms_customer_address_type
export const ADDRESS_TYPE_UNLOAD = 2 // 卸货地址，字典 tms_customer_address_type

/** TMS 运输订单状态枚举 */
export const TmsOrderStatusEnum = {
  PENDING_ACCEPT: 5, // 待受理
  PENDING_DISPATCH: 10, // 待调度
  PART_DISPATCHED: 20, // 部分调度
  DISPATCHED: 30, // 已调度
  IN_TRANSIT: 40, // 运输中
  SIGNED: 50, // 已签收
  CANCELED: 60 // 已取消
} as const

/** TMS 业务模式枚举 */
export const TmsTransportModeEnum = {
  FTL: 1, // 整车
  LTL: 2, // 零担
  BULK: 3 // 大宗分批
} as const

/** TMS 运输订单来源枚举 */
export const TmsOrderSourceTypeEnum = {
  MANUAL: 1, // 手工
  IMPORT: 2, // 导入
  SHIPPER: 3 // 货主端
} as const

/** TMS 主计量维度枚举 */
export const TmsMeasureTypeEnum = {
  WEIGHT: 1, // 重量
  VOLUME: 2, // 体积
  COUNT: 3 // 件数
} as const

/** TMS 结算状态枚举 */
export const TmsSettlementStatusEnum = {
  NONE: 0, // 未结算
  PART: 10, // 部分结算
  ALL: 20 // 已结清
} as const

/** TMS 费用方向枚举 */
export const TmsFeeDirectionEnum = {
  RECEIVABLE: 1, // 应收
  PAYABLE: 2 // 应付
} as const

/** TMS 计价方式枚举 */
export const TmsPriceTypeEnum = {
  FIXED: 1, // 一口价
  WEIGHT: 2, // 按重
  VOLUME: 3, // 按泡
  COUNT: 4 // 按件
} as const

export const TmsTripOutsourcedOptions = [
  { label: '自营', value: false },
  { label: '外协承运商', value: true }
] as const // TMS 派车承运方式选项

/** TMS 派车单状态枚举 */
export const TmsTripStatusEnum = {
  PENDING_DEPART: 10, // 待发车
  RUNNING: 20, // 运输中
  FINISHED: 30, // 已完成
  CANCELED: 40 // 已作废
} as const

/** TMS 经停站类型枚举 */
export const TmsTripStopTypeEnum = {
  LOAD: 1, // 装货
  UNLOAD: 2 // 卸货
} as const

/** TMS 经停站状态枚举 */
export const TmsTripStopStatusEnum = {
  PENDING: 10, // 待到达
  ARRIVED: 20, // 已到达
  FINISHED: 30 // 已完成
} as const

/** TMS 在途节点类型枚举 */
export const TmsTrackEventTypeEnum = {
  LOAD: 10, // 装货
  DEPART: 20, // 发车
  PASS: 30, // 途经
  ARRIVE: 40, // 到达
  UNLOAD: 50, // 卸货
  SIGN: 60 // 签收
} as const

/** TMS 回单状态枚举 */
export const TmsReceiptStatusEnum = {
  PENDING_UPLOAD: 0, // 待上传
  PENDING_AUDIT: 10, // 待核收
  AUDITED: 20, // 已核收
  REJECTED: 30, // 已驳回
  EXEMPTED: 40 // 豁免放行
} as const

/** TMS 异常类型枚举 */
export const TmsExceptionTypeEnum = {
  DETENTION: 10, // 压车
  DAMAGE: 20, // 货损
  SHORTAGE: 30, // 短少
  DELAY: 40, // 晚点
  TOTAL_LOSS: 50 // 全损
} as const

/** TMS 异常状态枚举 */
export const TmsExceptionStatusEnum = {
  PENDING: 0, // 待处理
  ADJUDICATED: 10, // 已定责
  CLOSED: 20 // 已关闭
} as const

/** TMS 异常责任方类型枚举 */
export const TmsExceptionLiableTypeEnum = {
  CUSTOMER: 10, // 货主
  CARRIER: 20, // 承运商
  DRIVER: 30, // 司机
  SELF: 40 // 我方/不可抗力
} as const

/** TMS 异常上报来源枚举 */
export const TmsExceptionReportSourceEnum = {
  DRIVER: 10, // 司机
  DISPATCHER: 20 // 调度
} as const

/** TMS 费用类型枚举 */
export const TmsFeeTypeEnum = {
  FREIGHT: 10, // 运费
  PREPAY: 20, // 预付款
  EMPTY_RUN: 30, // 放空费
  DETENTION: 40, // 压车费
  CANCEL: 50, // 取消费
  EXCEPTION: 60, // 异常理赔
  OTHER: 90 // 其他
} as const

/** TMS 费用来源枚举 */
export const TmsFeeSourceTypeEnum = {
  ORDER: 1, // 订单计价
  TRIP: 2, // 派车应付
  MANUAL: 3, // 人工增补扣款
  EXCEPTION: 4, // 异常定责
  RECEIPT: 5 // 大宗回单核收
} as const

export const TmsFeeSharedOptions = [
  { label: '订单直属', value: false },
  { label: '车次共享', value: true }
] as const // TMS 应付费用归属选项

export const TmsFeeDeductOptions = [
  { label: '增补', value: false },
  { label: '扣款', value: true }
] as const // TMS 费用增补、扣款选项

export const TmsFeeBilledOptions = [
  { label: '未入账', value: false },
  { label: '已入账', value: true }
] as const // TMS 费用入账状态选项

/** TMS 对账单状态枚举 */
export const TmsStatementStatusEnum = {
  DRAFT: 10, // 草稿
  CONFIRMED: 20 // 已确认
} as const

/** TMS 货主确认状态枚举 */
export const TmsCustomerConfirmStatusEnum = {
  NOT_SENT: 0, // 未推送
  PENDING: 10, // 待确认
  CONFIRMED: 20, // 已确认
  DISPUTED: 30 // 有异议
} as const

/** TMS 对账单行类型枚举 */
export const TmsStatementItemTypeEnum = {
  FEE: 1, // 费用
  ADJUST: 2 // 调差
} as const

/** TMS 收付款单状态枚举 */
export const TmsPaymentStatusEnum = {
  SETTLED: 10, // 已核销
  VOIDED: 20 // 已作废
} as const

export const PAYMENT_METHOD_BANK = 1 // 银行转账，字典 tms_payment_method

export const TmsHomeTrendMonthOptions = [
  { label: '近 6 月', value: 6 },
  { label: '近 12 月', value: 12 }
] as const // TMS 首页经营趋势的月份范围选项

/** TMS 证照类型枚举 */
export const TmsCertTypeEnum = {
  CARRIER_LICENSE: 11, // 道路运输经营许可证
  VEHICLE_LICENSE: 21, // 行驶证
  VEHICLE_TRANSPORT: 22, // 道路运输证
  VEHICLE_COMPULSORY: 23, // 交强险
  VEHICLE_COMMERCIAL: 24, // 商业险
  DRIVER_LICENSE: 31, // 驾驶证
  DRIVER_QUALIFICATION: 32 // 从业资格证
} as const

export const TmsDriverTaskTabOptions = [
  { label: '待发车', value: 1 },
  { label: '运输中', value: 2 },
  { label: '已完成', value: 3 }
] as const // TMS 司机端任务状态选项

export const TmsDriverExceptionProgressOptions = [
  { label: '处理中', value: 0 },
  { label: '已处理', value: 1 }
] as const // TMS 司机端异常处理进度选项
