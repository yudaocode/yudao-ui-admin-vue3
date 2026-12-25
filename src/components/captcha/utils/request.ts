import type { InjectionKey } from 'vue'

/** 验证码响应，不使用 CommonResult 包装 */
export interface CaptchaRespVO {
  repCode: string // 响应码，0000 表示成功
  repMsg?: string // 响应提示
  repData?: any // 响应数据
}

/** 验证码请求 */
export interface CaptchaRequest {
  getCode: (data: any) => Promise<CaptchaRespVO> // 获取验证图片以及 token
  reqCheck: (data: any) => Promise<CaptchaRespVO> // 滑动验证
}

/** 替换验证码请求，未提供时使用登录页的请求；目前只有滑块验证组件（VerifySlide，类型 blockPuzzle）支持 */
export const captchaRequestKey: InjectionKey<CaptchaRequest> = Symbol('captchaRequest')
