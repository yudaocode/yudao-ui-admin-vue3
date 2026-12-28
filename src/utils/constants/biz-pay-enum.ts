/**
 * 支付渠道枚举
 */
export const PayChannelEnum = {
  WX_PUB: {
    code: 'wx_pub',
    name: '微信 JSAPI 支付'
  }, // 微信 JSAPI 支付
  WX_LITE: {
    code: 'wx_lite',
    name: '微信小程序支付'
  }, // 微信小程序支付
  WX_APP: {
    code: 'wx_app',
    name: '微信 APP 支付'
  }, // 微信 APP 支付
  WX_NATIVE: {
    code: 'wx_native',
    name: '微信 Native 支付'
  }, // 微信 Native 支付
  WX_WAP: {
    code: 'wx_wap',
    name: '微信 WAP 网站支付'
  }, // 微信 WAP 网站支付
  WX_BAR: {
    code: 'wx_bar',
    name: '微信条码支付'
  }, // 微信条码支付
  ALIPAY_PC: {
    code: 'alipay_pc',
    name: '支付宝 PC 网站支付'
  }, // 支付宝 PC 网站支付
  ALIPAY_WAP: {
    code: 'alipay_wap',
    name: '支付宝 WAP 网站支付'
  }, // 支付宝 WAP 网站支付
  ALIPAY_APP: {
    code: 'alipay_app',
    name: '支付宝 APP 支付'
  }, // 支付宝 APP 支付
  ALIPAY_QR: {
    code: 'alipay_qr',
    name: '支付宝扫码支付'
  }, // 支付宝扫码支付
  ALIPAY_BAR: {
    code: 'alipay_bar',
    name: '支付宝条码支付'
  }, // 支付宝条码支付
  WALLET: {
    code: 'wallet',
    name: '钱包支付'
  }, // 钱包支付
  MOCK: {
    code: 'mock',
    name: '模拟支付'
  } // 模拟支付
}

/**
 * 支付的展示模式枚举
 */
export const PayDisplayModeEnum = {
  URL: {
    mode: 'url'
  }, // 跳转链接
  IFRAME: {
    mode: 'iframe'
  }, // IFrame 内嵌链接
  FORM: {
    mode: 'form'
  }, // HTML 表单提交
  QR_CODE: {
    mode: 'qr_code'
  }, // 二维码的文字内容
  APP: {
    mode: 'app'
  } // 应用（Android、iOS、微信小程序、微信公众号等），需自定义处理
}

/**
 * 支付类型枚举
 */
export const PayType = {
  WECHAT: 'WECHAT', // 微信支付
  ALIPAY: 'ALIPAY', // 支付宝支付
  MOCK: 'MOCK' // 模拟支付
}

/**
 * 支付订单状态枚举
 */
export const PayOrderStatusEnum = {
  WAITING: {
    status: 0,
    name: '未支付'
  }, // 未支付
  SUCCESS: {
    status: 10,
    name: '已支付'
  }, // 已支付
  CLOSED: {
    status: 20,
    name: '已关闭'
  } // 已关闭
}
