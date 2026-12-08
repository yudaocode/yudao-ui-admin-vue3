/**
 * 大屏查看器（后台预览、匿名分享共用）的取详情与组件取数：
 * 有分享令牌时走匿名接口（请求头 Aj-Share-Token，不带登录令牌和租户头，遇 401 不跳登录页），否则走管理端接口。
 * 返回值、失败时抛出的错误与宿主接口相同；管理端组件取数例外：以请求选项 silent 调用，交给调用方提示的错误
 * （SilentRequestError）由这里合并提示后原样抛出。
 */
import { ElNotification } from 'element-plus'
import { SilentRequestError } from '@/config/axios/service'
import { getAccessToken, getTenantId, getVisitTenantId } from '@/utils/auth'
import type { AjDashboardGetDataReqVO } from '@/api/report/ajreport/dashboard'
import {
  getDashboardData as getDashboardDataApi,
  getDashboardDataPage as getDashboardDataPageApi,
  getDashboardDesign
} from '@/api/report/ajreport/dashboard'
import {
  getShareDashboard,
  getShareDashboardData,
  getShareDashboardDataPage
} from '@/api/report/ajreport/share/access'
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

/**
 * 当前取数的访问身份：匿名分享为分享令牌，管理端为登录令牌、租户、访问租户（与宿主请求头的来源相同）。
 * 只有身份相同的取数才能共用同一个在途请求（见 widgetData.ts），不跨匿名与登录、跨租户或续期前后的令牌共享结果
 */
export function getDataAccessScope() {
  if (shareAccessToken) {
    return ['share', shareAccessToken]
  }
  return ['admin', getAccessToken() || '', getTenantId() || '', getVisitTenantId() || '']
}

/** 获得大屏设计 */
export function getDashboard(reportCode: string) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboard(token))
  }
  return getDashboardDesign(reportCode)
}

/** 管理端取数的请求体带上当前大屏的编码；匿名分享分支不调用 */
const withReportCode = (data: AjDashboardGetDataReqVO, reportCode?: string) =>
  reportCode ? { ...data, reportCode } : data

/** 管理端取数失败的合并提示：同一大屏、同样的错误在这段时间内只提示一次 */
const DATA_ERROR_MERGE_MS = 3000
const dataErrorShownAt = new Map<string, number>() // key 为「大屏编码 + 错误文字」，value 为提示时间

/**
 * 提示管理端取数失败：多个组件同时取数失败时（各自发请求），同一大屏、同样的错误只保留第一次提示，不同错误分别提示。
 * 只处理宿主交给调用方提示的 SilentRequestError；901、解密失败等宿主已提示的错误，以及 401 登出、请求取消，不在这里提示
 */
const notifyDataError = (reportCode: string | undefined, error: unknown) => {
  if (!(error instanceof SilentRequestError) || !error.message) {
    return
  }
  const now = Date.now()
  dataErrorShownAt.forEach((time, key) => {
    if (now - time >= DATA_ERROR_MERGE_MS) {
      dataErrorShownAt.delete(key)
    }
  })
  const key = (reportCode || '') + '\n' + error.message
  if (dataErrorShownAt.has(key)) {
    return
  }
  dataErrorShownAt.set(key, now)
  // 与宿主请求封装的业务错误提示一致
  ElNotification.error({ title: error.message })
}

/**
 * 获得组件数据
 *
 * 管理端取数失败不由宿主逐个提示，按大屏合并后提示（见 notifyDataError），再原样抛出；匿名分享不变
 * @param reportCode 当前大屏的编码：管理端取数的请求体必须带它（后端按它校验大屏的查看权限和可见范围，不带会被拒绝），
 *                   也用于合并提示；匿名分享取数由令牌决定大屏，不带
 */
export function getDashboardData(data: AjDashboardGetDataReqVO, reportCode?: string) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboardData(token, data))
  }
  return getDashboardDataApi(withReportCode(data, reportCode), true).catch((error) => {
    notifyDataError(reportCode, error)
    throw error
  })
}

/**
 * 获得表格的一页数据：contextData 带 pageNo、pageSize，返回当前页的行和全部行数；失败的提示同 getDashboardData
 * @param reportCode 当前大屏的编码，含义同 getDashboardData
 */
export function getDashboardDataPage(data: AjDashboardGetDataReqVO, reportCode?: string) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboardDataPage(token, data))
  }
  return getDashboardDataPageApi(withReportCode(data, reportCode), true).catch((error) => {
    notifyDataError(reportCode, error)
    throw error
  })
}
