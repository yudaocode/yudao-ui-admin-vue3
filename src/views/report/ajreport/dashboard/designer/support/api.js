// TODO @AI：是不是去掉，都换成我们系统自带的 api 噢？DONE：保存、详情、数据集、导出、导入、文件列表和上传已由调用方直接调宿主接口与 useUpload（R1）；这里只剩查看器与组件取数的「有分享令牌走匿名接口，否则走管理端接口」切换和失效通知
/**
 * 大屏查看器（后台预览、匿名分享共用）的取详情与组件取数：
 * 有分享令牌时走匿名接口（请求头 Aj-Share-Token，不带登录令牌和租户头，遇 401 不跳登录页），否则走管理端接口。
 * 返回值、失败时抛出的错误与宿主接口相同。
 *
 * 匿名分享页：setShareAccessToken(token) 之后切到匿名接口；clearShareAccessToken() 恢复。
 * 分享页通过 setShareAccessRejectedHandler 注册回调，匿名请求被服务端判为「链接已失效」时立即收到通知。
 */
import * as DashboardApi from '@/api/report/ajreport/dashboard'

let shareAccessToken = ''
/** 分享被服务端拒绝时的回调（由分享页注册）：令牌失效、分享撤销或过期后立即通知，不等下一次续期 */
let shareAccessRejectedHandler = null
/** 后端对令牌失效、分享撤销、过期统一返回的错误码 AJ_SHARE_LINK_INVALID */
const SHARE_LINK_INVALID_CODE = '1003002191'

export function setShareAccessToken(token) {
  shareAccessToken = token || ''
}

export function clearShareAccessToken() {
  shareAccessToken = ''
}

export function setShareAccessRejectedHandler(handler) {
  shareAccessRejectedHandler = typeof handler === 'function' ? handler : null
}

// 匿名请求被拒（令牌失效、分享撤销或过期）时通知分享页后原样抛出；
// 只在拒绝的是当前令牌时通知，续期前发出、续期后才返回的旧请求不再触发
const callShare = async (token, fn) => {
  try {
    return await fn()
  } catch (error) {
    const code = String(error?.code)
    if (
      (code === SHARE_LINK_INVALID_CODE || code === '401') &&
      token === shareAccessToken &&
      shareAccessRejectedHandler
    ) {
      try {
        shareAccessRejectedHandler(error)
      } catch (handlerError) {
        console.error('分享失效处理失败', handlerError)
      }
    }
    throw error
  }
}

// 获得大屏设计
export function getDashboard(reportCode) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => DashboardApi.getShareDashboard(token))
  }
  return DashboardApi.getDashboard(reportCode)
}

// 组件取数
export function getDashboardData(data) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => DashboardApi.getShareDashboardData(token, data))
  }
  return DashboardApi.getDashboardData(data)
}
