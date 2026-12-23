// ========== MALL - 商品模块 ==========

/**
 * 商品 首页 日期类型
 */
export enum TimeRangeTypeEnum {
  DAY30 = 1, // 近 30 天
  WEEK = 7, // 本周
  MONTH = 30, // 本月
  YEAR = 365 // 本年
}

/**
 * 商品 SPU 状态
 */
export const ProductSpuStatusEnum = {
  RECYCLE: {
    status: -1,
    name: '回收站'
  }, // 回收站
  DISABLE: {
    status: 0,
    name: '下架'
  }, // 仓库中（下架）
  ENABLE: {
    status: 1,
    name: '上架'
  } // 出售中（上架）
}

// ========== MALL - 营销模块 ==========

/**
 * 优惠劵模板的有限期类型的枚举
 */
export const CouponTemplateValidityTypeEnum = {
  DATE: {
    type: 1,
    name: '固定日期可用'
  }, // 固定日期可用
  TERM: {
    type: 2,
    name: '领取之后可用'
  } // 领取之后可用
}

/**
 * 优惠劵模板的领取方式的枚举
 */
export const CouponTemplateTakeTypeEnum = {
  USER: {
    type: 1,
    name: '直接领取'
  }, // 直接领取
  ADMIN: {
    type: 2,
    name: '指定发放'
  }, // 指定发放
  REGISTER: {
    type: 3,
    name: '新人券'
  } // 新人券
}

/**
 * 营销的商品范围枚举
 */
export const PromotionProductScopeEnum = {
  ALL: {
    scope: 1,
    name: '通用劵'
  }, // 通用券（全部商品）
  SPU: {
    scope: 2,
    name: '商品劵'
  }, // 指定商品
  CATEGORY: {
    scope: 3,
    name: '品类劵'
  } // 指定分类
}

/**
 * 营销的条件类型枚举
 */
export const PromotionConditionTypeEnum = {
  PRICE: {
    type: 10,
    name: '满 N 元'
  }, // 满 N 元
  COUNT: {
    type: 20,
    name: '满 N 件'
  } // 满 N 件
}

/**
 * 优惠类型枚举
 */
export const PromotionDiscountTypeEnum = {
  PRICE: {
    type: 1,
    name: '满减'
  }, // 满减（具体金额）
  PERCENT: {
    type: 2,
    name: '折扣'
  } // 折扣（百分比）
}

/**
 * 客服消息类型枚举
 */
export const KeFuMessageContentTypeEnum = {
  TEXT: 1, // 文本消息
  IMAGE: 2, // 图片消息
  VOICE: 3, // 语音消息
  VIDEO: 4, // 视频消息
  SYSTEM: 5, // 系统消息
  // ========== 商城特殊消息 ==========
  PRODUCT: 10, // 商品消息
  ORDER: 11 // 订单消息
}

/**
 * Promotion 的 WebSocket 消息类型枚举
 */
export const WebSocketMessageTypeConstants = {
  KEFU_MESSAGE_TYPE: 'kefu_message_type', // 客服消息类型
  KEFU_MESSAGE_ADMIN_READ: 'kefu_message_read_status_change' // 客服消息管理员已读
}

// ========== MALL - 交易模块 ==========

/**
 * 分销关系绑定模式枚举
 */
export const BrokerageBindModeEnum = {
  ANYTIME: {
    mode: 1,
    name: '首次绑定'
  }, // 首次绑定
  REGISTER: {
    mode: 2,
    name: '注册绑定'
  }, // 注册绑定
  OVERRIDE: {
    mode: 3,
    name: '覆盖绑定'
  } // 覆盖绑定
}
/**
 * 分佣模式枚举
 */
export const BrokerageEnabledConditionEnum = {
  ALL: {
    condition: 1,
    name: '人人分销'
  }, // 人人分销
  ADMIN: {
    condition: 2,
    name: '指定分销'
  } // 指定分销
}
/**
 * 佣金记录业务类型枚举
 */
export const BrokerageRecordBizTypeEnum = {
  ORDER: {
    type: 1,
    name: '获得推广佣金'
  }, // 获得推广佣金
  WITHDRAW: {
    type: 2,
    name: '提现申请'
  } // 提现申请
}
/**
 * 佣金提现状态枚举
 */
export const BrokerageWithdrawStatusEnum = {
  AUDITING: {
    status: 0,
    name: '审核中'
  }, // 审核中
  AUDIT_SUCCESS: {
    status: 10,
    name: '审核通过'
  }, // 审核通过
  AUDIT_FAIL: {
    status: 20,
    name: '审核不通过'
  }, // 审核不通过
  WITHDRAW_SUCCESS: {
    status: 11,
    name: '提现成功'
  }, // 提现成功
  WITHDRAW_FAIL: {
    status: 21,
    name: '提现失败'
  } // 提现失败
}
/**
 * 佣金提现类型枚举
 */
export const BrokerageWithdrawTypeEnum = {
  WALLET: {
    type: 1,
    name: '钱包'
  }, // 钱包
  BANK: {
    type: 2,
    name: '银行卡'
  }, // 银行卡
  WECHAT: {
    type: 3,
    name: '微信'
  }, // 微信
  ALIPAY: {
    type: 4,
    name: '支付宝'
  } // 支付宝
}

/**
 * 配送方式枚举
 */
export const DeliveryTypeEnum = {
  EXPRESS: {
    type: 1,
    name: '快递发货'
  }, // 快递发货
  PICK_UP: {
    type: 2,
    name: '到店自提'
  } // 到店自提
}
/**
 * 交易订单 - 状态
 */
export const TradeOrderStatusEnum = {
  UNPAID: {
    status: 0,
    name: '待支付'
  }, // 待支付
  UNDELIVERED: {
    status: 10,
    name: '待发货'
  }, // 待发货
  DELIVERED: {
    status: 20,
    name: '已发货'
  }, // 已发货，待收货
  COMPLETED: {
    status: 30,
    name: '已完成'
  }, // 已完成
  CANCELED: {
    status: 40,
    name: '已取消'
  } // 已取消
}
