import { openWindow } from './window'

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'blob:'])
const SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:/i // 显式写出的协议，如 https:

/**
 * URL 是否可安全打开：只允许 http、https、blob 协议
 *
 * 没写协议的地址只允许本站：协议相对地址（如 //evil.com、/\evil.com）会被解析到其它站点
 */
export function isOpenableUrl(url?: string | null): boolean {
  if (!url) {
    return false
  }
  try {
    const parsed = new URL(url, window.location.origin)
    if (!SAFE_PROTOCOLS.has(parsed.protocol)) {
      return false
    }
    return SCHEME_PATTERN.test(url.trim()) || parsed.host === window.location.host
  } catch {
    return false
  }
}

/** 打开安全 URL */
export function openSafeUrl(url?: string | null): void {
  if (!url || !isOpenableUrl(url)) {
    return
  }
  openWindow(url)
}

/**
 * 在新窗口打开异步获取的地址：点击时同步打开空白窗口，避免浏览器拦截异步弹窗；
 * 获取失败或地址不允许打开时关闭该窗口
 */
export async function openAsyncUrlWindow(getUrl: () => Promise<string>): Promise<void> {
  const newWindow = window.open('', '_blank')
  try {
    const url = await getUrl()
    if (!isOpenableUrl(url)) {
      newWindow?.close()
      return
    }
    if (!newWindow) {
      openSafeUrl(url)
      return
    }
    newWindow.opener = null
    newWindow.location.href = url
  } catch (error) {
    newWindow?.close()
    throw error
  }
}
