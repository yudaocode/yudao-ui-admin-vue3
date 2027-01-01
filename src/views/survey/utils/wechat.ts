import { getSurveyShareWechatJsapiSignature } from '@/api/survey/share'

const SDK_URL = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js'
const SDK_TIMEOUT = 10000 // 加载 JS-SDK 的超时时间，单位毫秒
const JS_API_LIST = ['updateAppMessageShareData', 'updateTimelineShareData']
const AUTH_KEY_PREFIX = 'survey-wechat-auth:' // 等待回调的微信授权
const TOKEN_KEY_PREFIX = 'survey-wechat-token:' // 微信授权签发的访问凭证

/** 微信 JS-SDK，只声明用到的方法 */
interface WechatJsSdk {
  config: (options: {
    appId: string
    debug: boolean
    jsApiList: string[]
    nonceStr: string
    signature: string
    timestamp: number
  }) => void
  error: (callback: (result: unknown) => void) => void
  ready: (callback: () => void) => void
  updateAppMessageShareData: (data: WechatShareData & { desc: string }) => void
  updateTimelineShareData: (data: WechatShareData) => void
}

/** 分享卡片的公共内容 */
interface WechatShareData {
  imgUrl: string // 图标的完整地址
  link: string // 分享链接，域名须与当前页面一致
  title: string // 标题
}

/** 等待回调的微信授权，只在当前标签页内有效 */
export interface WechatPendingAuth {
  redirectUri: string // 发起授权时的回调地址
  state: string // 授权的 state，回调时核对，避免使用他人转发的授权结果
  ticket: string // 专属凭证，跳转后历史状态会丢失，没有时为空串
}

let sdkPromise: Promise<WechatJsSdk | null> | undefined // JS-SDK 加载结果，全部页面共用一次

/** 判断是否在微信内打开 */
export function isWeChatBrowser(): boolean {
  return /MicroMessenger/i.test(navigator.userAgent)
}

/** 加载微信 JS-SDK，仅微信内加载；超时或失败时返回 null，下次可以重试 */
export function loadWechatJsSdk(): Promise<WechatJsSdk | null> {
  if (!isWeChatBrowser()) {
    return Promise.resolve(null)
  }
  sdkPromise ??= new Promise((resolve) => {
    const script = document.createElement('script')
    const finish = (sdk: WechatJsSdk | null) => {
      window.clearTimeout(timer)
      if (!sdk) {
        sdkPromise = undefined
        script.remove()
      }
      resolve(sdk)
    }
    const timer = window.setTimeout(() => finish(null), SDK_TIMEOUT)
    script.src = SDK_URL
    script.async = true
    script.addEventListener('load', () => {
      finish((window as Window & { wx?: WechatJsSdk }).wx ?? null)
    })
    script.addEventListener('error', () => finish(null))
    document.head.append(script)
  })
  return sdkPromise
}

/** 获取用于签名的页面地址；iOS 微信始终按首次进入的地址校验，单页应用内跳转后不变 */
function getSignUrl(): string {
  const landingUrl = /iPhone|iPad|iPod/i.test(navigator.userAgent)
    ? performance.getEntriesByType('navigation')[0]?.name
    : ''
  return (landingUrl || window.location.href).split('#')[0]
}

/**
 * 设置微信分享卡片，非微信内不处理；失败时使用微信默认的分享效果，不影响填写
 *
 * @param code 问卷短码
 * @param share 分享内容，图标可以是站内路径，为空时使用默认图标
 */
export async function setupWechatShare(
  code: string,
  share: {
    desc: string
    image?: string | null
    link: string
    title: string
  }
): Promise<void> {
  try {
    const sdk = await loadWechatJsSdk()
    if (!sdk) {
      return
    }
    const signature = await getSurveyShareWechatJsapiSignature(code, getSignUrl())
    const { desc, image, link, title } = share
    const imgUrl = new URL(image || `${import.meta.env.BASE_URL}logo.gif`, window.location.origin)
      .href
    sdk.error((result) => console.warn('微信 JS-SDK 校验失败', result))
    sdk.config({
      debug: false,
      appId: signature.appId,
      timestamp: signature.timestamp,
      nonceStr: signature.nonceStr,
      signature: signature.signature,
      jsApiList: JS_API_LIST
    })
    sdk.ready(() => {
      sdk.updateAppMessageShareData({
        title,
        desc,
        link,
        imgUrl
      })
      sdk.updateTimelineShareData({ title, link, imgUrl })
    })
  } catch (error) {
    console.warn('微信分享卡片设置失败', error)
  }
}

/** 保存等待回调的微信授权 */
export function savePendingWechatAuth(code: string, auth: WechatPendingAuth) {
  sessionStorage.setItem(`${AUTH_KEY_PREFIX}${code}`, JSON.stringify(auth))
}

/** 取出等待回调的微信授权，只能使用一次；没有时返回 undefined */
export function takePendingWechatAuth(code: string): WechatPendingAuth | undefined {
  const key = `${AUTH_KEY_PREFIX}${code}`
  try {
    const text = sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    return text ? JSON.parse(text) : undefined
  } catch {
    return undefined
  }
}

/** 获取微信授权签发的访问凭证，没有时返回空串 */
export function getWechatToken(code: string): string {
  try {
    return sessionStorage.getItem(`${TOKEN_KEY_PREFIX}${code}`) ?? ''
  } catch {
    return ''
  }
}

/** 保存微信授权签发的访问凭证，刷新页面时不需要重新授权；传入空串表示清除 */
export function setWechatToken(code: string, token: string) {
  const key = `${TOKEN_KEY_PREFIX}${code}`
  try {
    if (token) {
      sessionStorage.setItem(key, token)
    } else {
      sessionStorage.removeItem(key)
    }
  } catch (error) {
    // 浏览器禁用本地存储时，仅在本次打开期间有效
    console.warn('微信授权凭证保存失败', error)
  }
}
