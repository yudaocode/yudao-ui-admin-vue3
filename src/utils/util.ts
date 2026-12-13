import { isPlainObject } from './inference'

/**
 * 获取嵌套对象的字段值
 * @param obj - 要查找的对象
 * @param path - 用于查找字段的路径，使用小数点分隔
 * @returns 字段值，或者未找到时返回 undefined
 */
export function getNestedValue<T>(obj: T, path: string): any {
  if (typeof path !== 'string' || path.length === 0) {
    throw new Error('Path must be a non-empty string')
  }
  // 把路径字符串按 "." 分割成数组
  const keys = path.split('.') as (number | string)[]

  let current: any = obj

  for (const key of keys) {
    if (current === null || current === undefined) {
      return undefined
    }
    current = current[key as keyof typeof current]
  }

  return current
}

/**
 * 获取链接的参数值（值类型）
 * @param key 参数键名
 * @param urlStr 链接地址，默认为当前浏览器的地址
 */
export function getUrlNumberValue(key: string, urlStr: string = location.href): number {
  return Number(getUrlValue(key, urlStr))
}

/**
 * 获取链接的参数值
 * @param key 参数键名
 * @param urlStr 链接地址，默认为当前浏览器的地址
 */
export function getUrlValue(key: string, urlStr: string = location.href): string {
  if (!urlStr || !key) return ''
  const url = new URL(decodeURIComponent(urlStr))
  return url.searchParams.get(key) ?? ''
}

/**
 * 将值复制到目标对象，且以目标对象属性为准，例：target: {a:1} source:{a:2,b:3} 结果为：{a:2}
 * @param target 目标对象
 * @param source 源对象
 */
export function copyValueToTarget(target: any, source: any) {
  const newObj = Object.assign({}, target, source)
  // 删除多余属性
  Object.keys(newObj).forEach((key) => {
    // 如果不是target中的属性则删除
    if (!Object.keys(target).includes(key)) {
      delete newObj[key]
    }
  })
  // 更新目标对象值
  Object.assign(target, newObj)
}

/** 实现 groupBy 功能 */
export function groupBy(array: any[], key: string) {
  const result: Record<string, any[]> = {}
  for (const item of array) {
    const groupKey = item[key]
    if (!result[groupKey]) {
      result[groupKey] = []
    }
    result[groupKey].push(item)
  }
  return result
}

/**
 * 解析 JSON 字符串
 *
 * @param str
 */
export function jsonParse(str: string) {
  try {
    return JSON.parse(str)
  } catch {
    console.warn(`str[${str}] 不是一个 JSON 字符串`)
    return str
  }
}

/**
 * 解析 JSON 对象字符串
 *
 * @param str JSON 字符串
 * @return JSON 对象；为空、格式错误或不是对象时，返回 undefined
 */
export function jsonParseObject(str?: string): Record<string, any> | undefined {
  if (!str?.trim()) {
    return undefined
  }
  try {
    const value = JSON.parse(str)
    return isPlainObject(value) ? value : undefined
  } catch {
    return undefined
  }
}

/**
 * 查找数组对象的某个下标
 * @param {Array} ary 查找的数组
 * @param {Functon} fn 判断的方法
 */
export function findIndex<T = Recordable>(ary: Array<T>, fn: Fn): number {
  if (ary.findIndex) {
    return ary.findIndex(fn)
  }
  let index = -1
  ary.some((item: T, i: number, ary: Array<T>) => {
    const ret: T = fn(item, i, ary)
    if (ret) {
      index = i
      return ret
    }
  })
  return index
}

/**
 * 构建排序字段，入参是 Element Plus 表格 sort-change 的 { prop, order }
 * @param prop 字段名称
 * @param order 顺序
 */
export function buildSortingField({ prop, order }) {
  return { field: prop, order: order === 'ascending' ? 'asc' : 'desc' }
}

/**
 * 去掉字符串首尾空白
 */
export function trim(str: string) {
  return str.replace(/(^\s*)|(\s*$)/g, '')
}

/**
 * 截取字符串
 *
 * @param str 字符串
 * @param start 开始位置
 * @param end 结束位置
 */
export function subString(str: string, start: number, end: number) {
  if (str.length > end) {
    return str.slice(start, end)
  }
  return str
}

/** HTML 转义函数，防止 XSS */
export function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }
  return text.replace(/[&<>"']/g, (char) => map[char])
}

/**
 * 适配 echarts map 的地名
 *
 * @param areaName 地区名称
 */
export function areaReplace(areaName: string) {
  if (!areaName) {
    return areaName
  }
  return areaName
    .replace('维吾尔自治区', '')
    .replace('壮族自治区', '')
    .replace('回族自治区', '')
    .replace('自治区', '')
    .replace('省', '')
}

/**
 * 把对象转为 FormData
 *
 * 与上游不同：值为 undefined、null 的字段跳过，不写入 'undefined'、'null' 字符串；
 * 0、false、'' 照常写入；Blob / File 原样写入（File 保留文件名），其它值按字符串写入，
 * 不展开嵌套对象或数组，需要时请先自行 JSON.stringify
 */
export function objToFormData(obj: Recordable): FormData {
  const formData = new FormData()
  Object.keys(obj).forEach((key) => {
    const value = obj[key]
    if (value === undefined || value === null) {
      return
    }
    formData.append(key, value instanceof Blob ? value : String(value))
  })
  return formData
}
