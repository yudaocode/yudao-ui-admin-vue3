// TODO @AI：是不是去掉，都换成我们系统自带的 api 噢？DONE：保存、详情、数据集、导出、导入、文件列表和上传已由调用方直接调宿主接口与 useUpload（R1）；这里只剩查看器与组件取数的「有分享令牌走匿名接口，否则走管理端接口」切换和失效通知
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
// TODO @AI：这个放到 utils constants 里；DONE：移到 ajreport/utils/constants.ts 的 AJ_SHARE_LINK_INVALID_CODE

// TODO @AI：方法注释；DONE：本文件的方法都补了一行方法注释
/** 设置分享访问令牌：之后的详情、取数改走匿名接口 */
export function setShareAccessToken(token?: string | null) {
  shareAccessToken = token || ''
}

// TODO @AI：方法注释；DONE：同上
/** 清除分享访问令牌，恢复走管理端接口 */
export function clearShareAccessToken() {
  shareAccessToken = ''
}

// TODO @AI：方法注释；DONE：同上
/** 注册分享失效的回调：令牌失效、分享撤销或过期时立即通知分享页，不等下一次续期；传 null 取消 */
export function setShareAccessRejectedHandler(handler: ShareAccessRejectedHandler | null) {
  shareAccessRejectedHandler = typeof handler === 'function' ? handler : null
}

// TODO @AI：注释风格对齐；DONE：本文件的注释改成 /** */ 方法注释，与宿主一致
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

// TODO @AI：注释风格对齐；DONE：同上
/** 获得大屏设计 */
export function getDashboard(reportCode: string) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboard(token))
  }
  return DashboardApi.getDashboard(reportCode)
}

// TODO @AI：注释风格对齐；DONE：同上
/** 获得组件数据 */
export function getDashboardData(data: DashboardApi.AjDashboardChartReqVO) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboardData(token, data))
  }
  return DashboardApi.getDashboardData(data)
}

// TODO @AI：这个叫 api 有点怪？感觉他是 shareAccess ts 把？DONE：改名为 shareAccess.ts，调用方 widgetData.ts、viewer/index.vue、share/link/index.vue 已同步
