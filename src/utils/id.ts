/**
 * 解析数字 ID，超出安全范围时保留字符串
 *
 * 返回类型兼容现有 number 声明，大 ID 在运行时仍为 string；无效值返回 undefined
 */
export function parseId(value: unknown): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw === 'number') {
    if (!Number.isSafeInteger(raw) || raw < 0) {
      return undefined
    }
    return (raw < Number.MAX_SAFE_INTEGER ? raw : String(raw)) as number
  }
  if (typeof raw !== 'string' || !/^(?:0|[1-9]\d*)$/.test(raw)) {
    return undefined
  }
  const id = Number(raw)
  return (id < Number.MAX_SAFE_INTEGER ? id : raw) as number
}

/** 判断 ID 的值类型（number 或 string），不代替合法性校验；静态类型同 parseId 按 number 收窄 */
export function isIdType(value: unknown): value is number {
  return typeof value === 'number' || typeof value === 'string'
}

/** 判断必须大于零的业务 ID */
export function isPositiveId(value: unknown): value is number | string {
  if (!isIdType(value)) {
    return false
  }
  const id = parseId(value)
  return id !== undefined && id !== 0
}

/** 精确比较数字 ID，空游标按零比较 */
export function compareId(a?: number | string | null, b?: number | string | null): number {
  const left = a == null ? 0 : parseId(a)
  const right = b == null ? 0 : parseId(b)
  if (left === undefined || right === undefined) {
    throw new Error('无效的 ID')
  }
  const x = String(left)
  const y = String(right)
  if (x.length !== y.length) {
    return x.length - y.length
  }
  if (x === y) {
    return 0
  }
  return x < y ? -1 : 1
}

/** 生成 36 位带连字符的 UUID v4 */
export function generateUUID(): string {
  if (typeof crypto === 'object') {
    if (typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    if (typeof crypto.getRandomValues === 'function' && typeof Uint8Array === 'function') {
      const callback = (c: any) => {
        const num = Number(c)
        return (num ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (num / 4)))).toString(
          16
        )
      }
      return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, callback)
    }
  }
  let timestamp = new Date().getTime()
  let performanceNow =
    (typeof performance !== 'undefined' && performance.now && performance.now() * 1000) || 0
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    let random = Math.random() * 16
    if (timestamp > 0) {
      random = ((timestamp + random) % 16) | 0
      timestamp = Math.floor(timestamp / 16)
    } else {
      random = ((performanceNow + random) % 16) | 0
      performanceNow = Math.floor(performanceNow / 16)
    }
    return (c === 'x' ? random : (random & 0x3) | 0x8).toString(16)
  })
}

let unique = 0
/** 生成短编号，格式为 `${prefix}_${随机数}${自增序号}${时间戳}` */
export function buildShortId(prefix = ''): string {
  const time = Date.now()
  const random = Math.floor(Math.random() * 1_000_000_000)
  unique++
  return `${prefix}_${random}${unique}${String(time)}`
}

/**
 * 生成指定长度的随机字符串
 *
 * @param length 字符串长度
 */
export function generateRandomStr(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}
