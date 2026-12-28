export const MOBILE_REGEX = /^1(?:[38]\d|4[014-9]|5[0-35-9]|6[25-7]|7[0-8]|9[0-35-9])\d{8}$/ // 11 位大陆手机号，不带区号前缀
export const EMAIL_REGEX =
  /^[\w!#$%&'*+/=?^`{|}~-]+(?:\.[\w!#$%&'*+/=?^`{|}~-]+)*@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)+$/i // 单个邮箱，支持 + 别名和子域名
export const HTTP_URL_REGEX = /^https?:\/\/\S+$/i // http、https 地址，不含空白
export const MAC_REGEX = /^((([0-9a-f]{2}:){5})|(([0-9a-f]{2}-){5}))[0-9a-f]{2}$/i // MAC 地址，用冒号或短横线分隔

/** 校验 11 位大陆手机号，空值和空白返回 false */
export function isMobile(value?: null | string): boolean {
  return !!value && MOBILE_REGEX.test(value)
}

/** 校验单个邮箱，空值和空白返回 false */
export function isEmail(value?: null | string): boolean {
  return !!value && EMAIL_REGEX.test(value)
}

/** 校验服务器主机名或 IP，不包含协议、路径和端口 */
export function isServerHost(value?: null | string): boolean {
  if (!value || value.length > 253) {
    return false
  }
  const ipv4 = /^(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){3}$/
  if (value.includes(':')) {
    let address = value
    if (address.includes('.')) {
      const index = address.lastIndexOf(':')
      if (!ipv4.test(address.slice(index + 1))) {
        return false
      }
      address = `${address.slice(0, index + 1)}0:0`
    }
    const parts = address.split('::')
    if (
      parts.length > 2 ||
      !parts.every((part) => part === '' || /^[\da-f]{1,4}(?::[\da-f]{1,4})*$/i.test(part))
    ) {
      return false
    }
    const count = parts.reduce((total, part) => total + (part ? part.split(':').length : 0), 0)
    return parts.length === 2 ? count < 8 : count === 8
  }
  if (/^\d+(?:\.\d+){3}$/.test(value)) {
    return ipv4.test(value)
  }
  return /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*\.?$/i.test(
    value
  )
}

/** 判断字符串是否包含中文 */
export function hasChinese(str: string): boolean {
  return /[\u4E00-\u9FA5]/.test(str)
}
