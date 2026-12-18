/**
 * 与 `a == b` 结果相同的比较（ECMAScript IsLooselyEqual）。
 *
 * 大屏的取数结果、静态数据的单元格之间按 == 比较：同一列可能混有数字与数字字符串、null 与缺省值，
 * 改成 === 会改变匹配结果。这里把同样的规则显式写出来
 */
export function looseEqual(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true
  }
  const aNil = a === null || a === undefined
  const bNil = b === null || b === undefined
  if (aNil || bNil) {
    return aNil && bNil
  }
  // 同类型（含两个对象）且不全等：不相等，NaN 也在这里
  if (typeof a === typeof b || (isObjectLike(a) && isObjectLike(b))) {
    return false
  }
  if (isObjectLike(a)) {
    return looseEqual(toPrimitive(a), b)
  }
  if (isObjectLike(b)) {
    return looseEqual(a, toPrimitive(b))
  }
  if (typeof a === 'symbol' || typeof b === 'symbol') {
    return false
  }
  if (typeof a === 'bigint' || typeof b === 'bigint') {
    try {
      return toBigInt(a) === toBigInt(b)
    } catch {
      return false
    }
  }
  // 数字、字符串、布尔之间：都转成数字比较
  return Number(a) === Number(b)
}

/** BigInt 与字符串、数字、布尔比较时的转换；转换失败（如小数、非数字字符串）即不相等 */
function toBigInt(value: unknown) {
  return BigInt(value as bigint | boolean | number | string)
}

function isObjectLike(value: unknown): value is object {
  return value !== null && (typeof value === 'object' || typeof value === 'function')
}

/** ToPrimitive(value, default)：同 == 对对象的处理 */
function toPrimitive(value: object): unknown {
  const target = value as Record<PropertyKey, unknown>
  const exotic = target[Symbol.toPrimitive]
  if (typeof exotic === 'function') {
    return exotic.call(value, 'default')
  }
  for (const method of ['valueOf', 'toString']) {
    const fn = target[method]
    if (typeof fn === 'function') {
      const result: unknown = fn.call(value)
      if (!isObjectLike(result)) {
        return result
      }
    }
  }
  throw new TypeError('Cannot convert object to primitive value')
}
