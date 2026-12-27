/** TMS 结算方式枚举 */
export const TmsSettlementMethodEnum = {
  CASH: 1, // 现结
  COLLECT: 2, // 到付
  MONTHLY: 3, // 月结
  RECEIPT: 4 // 回单付
} as const

/** TMS 货主地址类型枚举 */
export const TmsCustomerAddressTypeEnum = {
  LOAD: 1, // 装货
  UNLOAD: 2, // 卸货
  COMMON: 3 // 通用
} as const

/** TMS 往来方类型枚举 */
export const TmsPartyTypeEnum = {
  CUSTOMER: 1, // 货主
  CARRIER: 2, // 承运商
  DRIVER: 3 // 司机
} as const

/** TMS 协同账号角色枚举 */
export const TmsPartyRoleEnum = {
  DEFAULT: 0, // 默认
  BUSINESS: 1, // 业务
  FINANCE: 2 // 财务
} as const

/** TMS 承运商类型枚举 */
export const TmsCarrierTypeEnum = {
  COMPANY: 1, // 企业承运商
  FLEET: 2 // 外协车队/个体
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
  MISSING: 30, // 未录入
  NOT_EFFECTIVE: 40 // 未生效
} as const

/** TMS 车牌颜色枚举 */
export const TmsPlateColorEnum = {
  BLUE: 1, // 蓝牌
  YELLOW: 2, // 黄牌
  GREEN: 3, // 绿牌
  YELLOW_GREEN: 4, // 黄绿牌
  OTHER: 9 // 其他
} as const

/** TMS 车辆类别枚举 */
export const TmsVehicleCategoryEnum = {
  MAIN: 1, // 主车
  TRAILER: 2 // 挂车
} as const

/** TMS 运力归属枚举 */
export const TmsOwnershipTypeEnum = {
  SELF: 1, // 自有
  OUTSOURCE: 2 // 外协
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
  SHIPPER: 3, // 货主端
  EXTERNAL: 4 // 外部系统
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

/** TMS 成本分摊规则枚举 */
export const TmsCostAllocateRuleEnum = {
  WEIGHT: 1, // 按重量
  VOLUME: 2, // 按体积
  COUNT: 3, // 按件数
  AVERAGE: 4 // 均摊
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

/** TMS 操作来源枚举 */
export const TmsOperatorSourceEnum = {
  DRIVER: 10, // 司机打卡
  DISPATCHER: 20 // 调度代操作
} as const

/** TMS 回单状态枚举 */
export const TmsReceiptStatusEnum = {
  PENDING_UPLOAD: 0, // 待上传
  PENDING_AUDIT: 10, // 待核收
  AUDITED: 20, // 已核收
  REJECTED: 30, // 已驳回
  EXEMPTED: 40 // 豁免放行
} as const

/** TMS 纸质回单状态枚举 */
export const TmsReceiptPaperStatusEnum = {
  NONE: 0, // 无需纸质
  PENDING_SEND: 10, // 待寄出
  SENT: 20, // 已寄出
  RECEIVED: 30 // 已签收
} as const

/** TMS 亏吨处理方式枚举 */
export const TmsReceiptLossHandleEnum = {
  EXCEPTION: 1, // 转短少异常
  EXEMPT: 2 // 免扣
} as const

/** TMS 异常类型枚举 */
export const TmsExceptionTypeEnum = {
  DETENTION: 10, // 压车
  DAMAGE: 20, // 货损
  SHORTAGE: 30, // 短少
  DELAY: 40, // 晚点
  TOTAL_LOSS: 50, // 全损
  REVERSE: 90 // 冲正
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
  DISPATCHER: 20, // 调度
  RECEIPT: 30 // 回单核收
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
  DISPUTED: 30, // 有异议
  PROXY_CONFIRMED: 40 // 财务代确认
} as const

/** TMS 对账单行类型枚举 */
export const TmsStatementItemTypeEnum = {
  FEE: 1, // 费用
  ADJUST: 2 // 调差
} as const

/** TMS 对账调差原因枚举 */
export const TmsStatementAdjustReasonEnum = {
  ROUND: 1, // 抹零
  TAIL: 2, // 尾差
  DISCOUNT: 3, // 协商让利
  OTHER: 9 // 其他
} as const

/** TMS 收付方式枚举 */
export const TmsPaymentMethodEnum = {
  BANK: 1, // 银行转账
  CASH: 2, // 现金
  WECHAT: 3, // 微信
  ALIPAY: 4, // 支付宝
  DRAFT: 5, // 承兑汇票
  OTHER: 9 // 其他
} as const

/** TMS 收付款单状态枚举 */
export const TmsPaymentStatusEnum = {
  SETTLED: 10, // 已核销
  VOIDED: 20 // 已作废
} as const

/** TMS 货主端订单状态枚举 */
export const TmsPortalOrderStatusEnum = {
  PENDING_ACCEPT: 1, // 待受理
  ACCEPTED: 2, // 已受理
  LOADED: 3, // 已配载
  IN_TRANSIT: 4, // 运输中
  SIGNED: 5, // 已签收
  CANCELED: 6 // 已取消
} as const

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
