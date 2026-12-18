/**
 * 由数据决定的图片地址（表格的图片列、图片组件绑定数据集）的可信规则。
 *
 * 只接受两种写法：
 * 1. http://、https:// 开头的完整地址（任意站点，如对象存储）；
 * 2. 以单个 / 开头的本站路径（如宿主文件服务返回的 /admin-api/infra/file/...）。
 *    // 开头的协议相对地址（以及浏览器同样按它解析的 /\ 开头）不论指向哪个站点都不算本站路径，不显示；需要时写完整的 http(s) 地址。
 * data:、blob:、javascript: 等其他协议、相对路径、不带协议的普通文字，或无法解析的值，一律不显示。
 * 只作为 img 的 src 使用，不拼接任何标签
 */

/** 值是否为空：null、undefined、空白字符串 */
export const isEmptyImageValue = (value: unknown) =>
  value === null || value === undefined || (typeof value === 'string' && !value.trim())

/** http、https 完整地址 */
const ABSOLUTE_URL_PATTERN = /^https?:\/\//i
/** 本站路径：单个 / 开头；// 或 /\ 开头是协议相对地址，不算 */
const SITE_PATH_PATTERN = /^\/(?![/\\])/

/**
 * 转成可用于 img src 的地址：可信时返回解析后的完整地址，否则返回空串（规则见文件头）
 * @param value 数据里的图片地址（只认字符串）
 */
export const toTrustedImageUrl = (value: unknown): string => {
  if (typeof value !== 'string') {
    return ''
  }
  const text = value.trim()
  const absolute = ABSOLUTE_URL_PATTERN.test(text)
  if (!absolute && !SITE_PATH_PATTERN.test(text)) {
    return ''
  }
  let url: URL
  try {
    url = new URL(text, window.location.href)
  } catch {
    return ''
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return ''
  }
  // 本站路径除了写法是单个 / 开头，解析后还必须仍在本站；完整地址不做站点限制
  return absolute || url.origin === window.location.origin ? url.href : ''
}
