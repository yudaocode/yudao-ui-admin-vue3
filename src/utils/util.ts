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
 * 获取链接的查询参数值
 * @param key 参数键名
 * @param urlStr 链接地址，默认为当前浏览器的地址
 */
export function getQueryParam(key: string, urlStr: string = location.href): string {
  if (!urlStr || !key) {
    return ''
  }
  const url = new URL(decodeURIComponent(urlStr))
  return url.searchParams.get(key) ?? ''
}

/**
 * 将值复制到目标对象，且以目标对象属性为准，例：target: {a:1} source:{a:2,b:3} 结果为：{a:2}
 * @param target 目标对象
 * @param source 源对象
 */
export function assignExistingKeys(target: any, source: any) {
  const newObj = Object.assign({}, target, source)
  // 只更新 target 已有的属性，source 多出的属性不写入
  Object.keys(target).forEach((key) => {
    target[key] = newObj[key]
  })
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
 * 解析 JSON 字符串，解析失败时告警并原样返回入参
 *
 * @param str JSON 字符串
 */
export function safeJsonParse(str: string) {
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
 * 构建排序字段，入参是 Element Plus 表格 sort-change 的 { prop, order }
 * @param prop 字段名称
 * @param order 顺序
 */
export function buildSortingField({ prop, order }) {
  return {
    field: prop,
    order: order === 'ascending' ? 'asc' : 'desc'
  }
}

/**
 * 去掉字符串首尾空白
 */
export function trim(str: string) {
  return str.replace(/(^\s*)|(\s*$)/g, '')
}

/**
 * 截断字符串：长度超过 end 时取 [start, end) 区间，否则原样返回
 *
 * @param str 字符串
 * @param start 开始位置
 * @param end 结束位置
 */
export function truncate(str: string, start: number, end: number) {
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

/** 富文本转换为纯文本：保留段落与换行，不执行脚本、不加载图片 */
export function htmlToText(html?: string): string {
  const content = (html ?? '').replace(/<br\s*\/?>|<\/(?:p|div|li|tr|h[1-6])>/gi, '$&\n')
  return (new DOMParser().parseFromString(content, 'text/html').body.textContent ?? '').trim()
}

/** 去掉整段文本首尾的 Markdown 代码块标记，用于处理 AI 返回的内容；流式输出中只有开头标记时，也可以去掉 */
export function stripCodeFence(text: string): string {
  return text
    .trim()
    .replace(/^```.*\n?/, '')
    .replace(/\n?```$/, '')
}

/**
 * 去掉地区名称的「省」「自治区」等行政区后缀，适配 echarts map 的地名
 *
 * @param areaName 地区名称
 */
export function stripAreaSuffix(areaName: string) {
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
