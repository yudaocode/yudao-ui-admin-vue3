// copy to vben-admin

const toString = Object.prototype.toString

export const is = (val: unknown, type: string) => {
  return toString.call(val) === `[object ${type}]`
}

export const isDef = <T = unknown>(val?: T): val is T => {
  return typeof val !== 'undefined'
}

export const isUnDef = <T = unknown>(val?: T): val is T => {
  return !isDef(val)
}

/** 是否为非 null 对象，数组、Date 等也算对象；普通对象用 isPlainObject */
export const isObject = (val: unknown): val is Record<any, any> => {
  return val !== null && typeof val === 'object'
}

/** 是否为普通对象（[object Object]），不含数组、Date 等 */
export const isPlainObject = (val: unknown): val is Record<any, any> => {
  return is(val, 'Object')
}

export const isEmpty = <T = unknown>(value?: T): boolean => {
  if (value === null || value === undefined) {
    return true
  }
  if (Array.isArray(value) || isString(value)) {
    return value.length === 0
  }

  if (value instanceof Map || value instanceof Set) {
    return value.size === 0
  }

  // 比 Vben 窄：只把普通对象按键数判空，Date、RegExp 等不算空
  if (isPlainObject(value)) {
    return Object.keys(value).length === 0
  }

  return false
}

export const isDate = (val: unknown): val is Date => {
  return is(val, 'Date')
}

export const isNull = (val: unknown): val is null => {
  return val === null
}

export const isNullAndUnDef = (val: unknown): val is null | undefined => {
  return isUnDef(val) && isNull(val)
}

export const isNullOrUnDef = (val: unknown): val is null | undefined => {
  return isUnDef(val) || isNull(val)
}

/** 是否为有限数字，NaN、Infinity 不算 */
export const isNumber = (val: unknown): val is number => {
  return typeof val === 'number' && Number.isFinite(val)
}

export const isPromise = <T = any>(val: unknown): val is Promise<T> => {
  return is(val, 'Promise') && isObject(val) && isFunction(val.then) && isFunction(val.catch)
}

export const isString = (val: unknown): val is string => {
  return typeof val === 'string'
}

export const isFunction = (val: unknown): val is Function => {
  return typeof val === 'function'
}

export const isBoolean = (val: unknown): val is boolean => {
  return typeof val === 'boolean'
}

export const isRegExp = (val: unknown): val is RegExp => {
  return is(val, 'RegExp')
}

export const isWindow = (val: any): val is Window => {
  return typeof window !== 'undefined' && is(val, 'Window')
}

export const isElement = (val: unknown): val is Element => {
  return isObject(val) && !!val.tagName
}

export const isMap = (val: unknown): val is Map<any, any> => {
  return is(val, 'Map')
}

export const isServer = typeof window === 'undefined'

export const isClient = !isServer

/** 是否为 http、https 绝对地址 */
export const isHttpUrl = (url?: string): boolean => {
  if (!url) {
    return false
  }
  // 使用 URL 解析，兼容 query、hash 中的中文、空格、嵌套链接等
  // 只认 http、https 外链，避免 javascript:、mailto: 等协议进入 window.open 或 iframe
  try {
    const { protocol } = new URL(url)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

export const isDark = (): boolean => {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

// 是否是图片链接
export const isImgPath = (path: string): boolean => {
  return /(https?:\/\/|data:image\/).*?\.(png|jpg|jpeg|gif|svg|webp|ico)/gi.test(path)
}

/** 是否为空值：只认 ''、null、undefined */
export const isEmptyVal = (value?: unknown): value is '' | null | undefined => {
  return value === '' || value === null || value === undefined
}
