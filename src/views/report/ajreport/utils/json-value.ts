/**
 * 取数结果、静态数据里的值（都来自 JSON）转成文本，结果与 `String(value)` 相同：
 * 数组按逗号连接，对象为 `[object Object]`，其余（字符串、数字、布尔、null、undefined）同 String
 */
export function jsonValueToString(value: unknown): string {
  if (Array.isArray(value)) {
    return value.join(',')
  }
  if (value !== null && typeof value === 'object') {
    return '[object Object]'
  }
  return String(value)
}
