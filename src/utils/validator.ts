export const MOBILE_REGEX =
  /^1(?:(?:3\d)|(?:4[014-9])|(?:5[0-35-9])|(?:6[25-7])|(?:7[0-8])|(?:8\d)|(?:9[0-35-9]))\d{8}$/ // 11 位大陆手机号，不带区号前缀

export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]{1,64}@([A-Za-z0-9-]{1,63}\.){1,8}[A-Za-z]{2,24}$/ // 单个邮箱，允许 + 别名和子域名

const URL_REGEX = new RegExp('^https?://[^\\u0000-\\u0020\\u00A0\\u3000<>"\'`\\\\]+$', 'i')

const ID_CARD_REGEX = /^[1-9]\d{16}[\dX]$/
const ID_CARD_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
const ID_CARD_CHECK_CODES = '10X98765432'

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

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

/** 校验 11 位大陆手机号，空值和空白返回 false */
export function isMobile(value?: null | string): boolean {
  return !!value && MOBILE_REGEX.test(value)
}

/** 校验单个邮箱，空值和空白返回 false */
export function isEmail(value?: null | string): boolean {
  return !!value && EMAIL_REGEX.test(value)
}

/** 校验 18 位身份证号，出生日期与校验码须正确，末位 X 须大写；空值和空白返回 false */
export function isIdCard(value?: null | string): boolean {
  if (!value || !ID_CARD_REGEX.test(value)) {
    return false
  }
  if (!isDateString(`${value.slice(6, 10)}-${value.slice(10, 12)}-${value.slice(12, 14)}`)) {
    return false
  }
  const sum = ID_CARD_WEIGHTS.reduce(
    (total, weight, index) => total + Number(value.charAt(index)) * weight,
    0
  )
  return ID_CARD_CHECK_CODES.charAt(sum % 11) === value.charAt(17)
}

/**
 * 校验 http(s) 地址，不允许空白、引号与尖括号；空值和空白返回 false
 *
 * 纯正则校验 http(s)://，与问卷后端规则对齐，用于校验输入；判断菜单等是否外链用 isHttpUrl，打开前的协议检查用 isOpenableUrl
 */
export function isUrl(value?: null | string): boolean {
  return !!value && URL_REGEX.test(value)
}

/** 校验真实存在的日期，格式 YYYY-MM-DD；空值和空白返回 false */
export function isDateString(value?: null | string): boolean {
  const match = value ? DATE_REGEX.exec(value) : null
  if (!match) {
    return false
  }
  const [year, month, day] = match.slice(1).map(Number)
  if (year < 1 || month < 1 || month > 12 || day < 1) {
    return false
  }
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  return day <= (month === 2 && leap ? 29 : MONTH_DAYS[month - 1])
}

/** 校验时间，格式 HH:mm 或 HH:mm:ss；空值和空白返回 false */
export function isTime(value?: null | string): boolean {
  return !!value && TIME_REGEX.test(value)
}
