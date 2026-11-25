/**
 * 大屏查看器（后台预览、匿名分享共用）的取详情与组件取数：
 * 有分享令牌时走匿名接口（请求头 Aj-Share-Token，不带登录令牌和租户头，遇 401 不跳登录页），否则走管理端接口。
 * 返回值、失败时抛出的错误与宿主接口相同。
 */
import * as DashboardApi from '@/api/report/ajreport/dashboard'
import { getShareDashboard, getShareDashboardData } from '@/api/report/ajreport/share/access'
import { AJ_SHARE_LINK_INVALID_CODE } from '@/views/report/ajreport/utils/constants'

/** 匿名分享请求被服务端拒绝（令牌失效、分享撤销或过期）时的回调，参数为原请求错误 */
export type ShareAccessRejectedHandler = (error: unknown) => void

let shareAccessToken = '' // 当前的分享访问令牌，为空时走管理端接口
let shareAccessRejectedHandler: ShareAccessRejectedHandler | null = null // 分享被服务端拒绝时的回调，由分享页注册

/** 设置分享访问令牌：之后的详情、取数改走匿名接口 */
export function setShareAccessToken(token?: string | null) {
  shareAccessToken = token || ''
}

/** 清除分享访问令牌，恢复走管理端接口 */
export function clearShareAccessToken() {
  shareAccessToken = ''
}

/** 注册分享失效的回调：令牌失效、分享撤销或过期时立即通知分享页，不等下一次续期；传 null 取消 */
export function setShareAccessRejectedHandler(handler: ShareAccessRejectedHandler | null) {
  shareAccessRejectedHandler = typeof handler === 'function' ? handler : null
}

/**
 * 调用匿名接口：被服务端拒绝（令牌失效、分享撤销或过期）时通知分享页，再原样抛出
 *
 * 只在拒绝的是当前令牌时通知：续期前发出、续期后才返回的旧请求不再触发
 */
const callShare = async <T>(token: string, fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn()
  } catch (error) {
    const code = String((error as { code?: unknown } | null)?.code)
    if (
      (code === AJ_SHARE_LINK_INVALID_CODE || code === '401') &&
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

/** 获得大屏设计 */
export function getDashboard(reportCode: string) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboard(token))
  }
  return DashboardApi.getDashboard(reportCode)
}

/** 获得组件数据 */
export function getDashboardData(data: DashboardApi.AjDashboardChartReqVO) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboardData(token, data))
  }
  return DashboardApi.getDashboardData(data)
}