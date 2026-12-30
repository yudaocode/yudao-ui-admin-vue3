import { isPlainObject } from './inference'

const BLANK_CHARS = ' \t\n\r\f\u000B\u00A0\u3000' // 含不间断空格、全角空格，不含零宽字符
const BLANK_PATTERN = new RegExp(`[${BLANK_CHARS}]+`, 'g')
const HTML_COMMENT_START = '<!--'
const HTML_COMMENT_END = '-->'
const HTML_TAG_NAME_REGEX = /^\/?[a-zA-Z]/
const HTML_ENTITY_REGEX = /&(nbsp|lt|gt|quot|apos|amp|#\d{1,7}|#x[0-9a-fA-F]{1,6});/g
const HTML_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  amp: '&'
}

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
 * 去掉首尾空白，含不间断空格与全角空格；逐字查找，耗时与文本长度成正比
 *
 * @param text 字符串
 */
export function trimBlank(text: string): string {
  let start = 0
  let end = text.length
  while (start < end && BLANK_CHARS.includes(text.charAt(start))) {
    start++
  }
  while (end > start && BLANK_CHARS.includes(text.charAt(end - 1))) {
    end--
  }
  return text.slice(start, end)
}

/**
 * 去掉全部空白，空白字符与 trimBlank 相同
 *
 * @param text 字符串
 */
export function removeBlank(text: string): string {
  return text.replace(BLANK_PATTERN, '')
}

/**
 * 是否为空或仅含空白，空白字符与 trimBlank 相同
 *
 * @param text 字符串
 */
export function isBlankText(text?: string | null): boolean {
  return !text || trimBlank(text) === ''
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

/**
 * 去掉 HTML 标签与注释，不解码实体；没有闭合的标签与注释保留原文
 *
 * @param text 富文本
 */
export function stripTags(text: string): string {
  return removeHtmlTags(removeHtmlComments(text))
}

/** 去掉注释，没有闭合的注释保留原文；逐段查找，耗时与文本长度成正比 */
function removeHtmlComments(text: string): string {
  let result = ''
  let index = 0
  let start = text.indexOf(HTML_COMMENT_START)
  while (start >= 0) {
    const end = text.indexOf(HTML_COMMENT_END, start + HTML_COMMENT_START.length)
    if (end < 0) {
      break
    }
    result += text.slice(index, start)
    index = end + HTML_COMMENT_END.length
    start = text.indexOf(HTML_COMMENT_START, index)
  }
  return result + text.slice(index)
}

/** 去掉标签，没有闭合的标签保留原文；逐段查找，耗时与文本长度成正比 */
function removeHtmlTags(text: string): string {
  let result = ''
  let index = 0
  let start = text.indexOf('<')
  while (start >= 0) {
    if (!HTML_TAG_NAME_REGEX.test(text.slice(start + 1, start + 3))) {
      start = text.indexOf('<', start + 1)
      continue
    }
    const end = text.indexOf('>', start)
    if (end < 0) {
      break
    }
    result += text.slice(index, start)
    index = end + 1
    start = text.indexOf('<', index)
  }
  return result + text.slice(index)
}

/**
 * 富文本转纯文本：去标签、解码实体、去首尾空白
 *
 * @param html 富文本
 * @returns 纯文本，为空时返回空串
 */
export function toPlainText(html?: string | null): string {
  if (!html) {
    return ''
  }
  const text = stripTags(html).replace(HTML_ENTITY_REGEX, (match, name: string) => {
    if (name.charAt(0) !== '#') {
      return HTML_ENTITIES[name]
    }
    const hex = name.charAt(1) === 'x'
    const code = parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10)
    // 代理码位不是完整字符，解码后会产生乱码
    const valid = code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)
    return valid ? String.fromCodePoint(code) : match
  })
  return trimBlank(text)
}

/**
 * 获取字符串的码点数，表情等补充字符按 1 个计
 *
 * @param text 字符串
 */
export function getCodePointLength(text: string): number {
  let length = 0
  for (const char of text) {
    length += char ? 1 : 0
  }
  return length
}

/**
 * 按码点截断字符串，超出时追加省略号，不会截断表情等补充字符
 *
 * @param text 字符串
 * @param max 保留的最大码点数，不含省略号；不大于 0 时返回空串
 */
export function truncateText(text: string, max: number): string {
  if (max <= 0) {
    return ''
  }
  if (text.length <= max) {
    return text
  }
  const chars = Array.from(text)
  return chars.length <= max ? text : `${chars.slice(0, max).join('')}…`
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
