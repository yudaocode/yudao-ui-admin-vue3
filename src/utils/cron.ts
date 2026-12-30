/**
 * CRON 表达式工具类
 * 提供 CRON 表达式的解析、格式化、验证等功能
 */

/** CRON 字段类型枚举 */
export enum CronFieldType {
  SECOND = 'second', // 秒
  MINUTE = 'minute', // 分
  HOUR = 'hour', // 时
  DAY = 'day', // 日
  MONTH = 'month', // 月
  WEEK = 'week', // 周
  YEAR = 'year' // 年
}

/** CRON 字段配置 */
export interface CronFieldConfig {
  key: CronFieldType
  label: string
  min: number
  max: number
  names?: Record<string, number> // 名称映射，如月份名称
}

export const CRON_FIELD_CONFIGS: Record<CronFieldType, CronFieldConfig> = {
  [CronFieldType.SECOND]: { key: CronFieldType.SECOND, label: '秒', min: 0, max: 59 },
  [CronFieldType.MINUTE]: { key: CronFieldType.MINUTE, label: '分', min: 0, max: 59 },
  [CronFieldType.HOUR]: { key: CronFieldType.HOUR, label: '时', min: 0, max: 23 },
  [CronFieldType.DAY]: { key: CronFieldType.DAY, label: '日', min: 1, max: 31 },
  [CronFieldType.MONTH]: {
    key: CronFieldType.MONTH,
    label: '月',
    min: 1,
    max: 12,
    names: {
      JAN: 1,
      FEB: 2,
      MAR: 3,
      APR: 4,
      MAY: 5,
      JUN: 6,
      JUL: 7,
      AUG: 8,
      SEP: 9,
      OCT: 10,
      NOV: 11,
      DEC: 12
    }
  },
  [CronFieldType.WEEK]: {
    key: CronFieldType.WEEK,
    label: '周',
    min: 0,
    max: 7,
    names: {
      SUN: 0,
      MON: 1,
      TUE: 2,
      WED: 3,
      THU: 4,
      FRI: 5,
      SAT: 6
    }
  },
  [CronFieldType.YEAR]: { key: CronFieldType.YEAR, label: '年', min: 1970, max: 2099 }
} // CRON 字段配置常量

/** 解析后的 CRON 字段 */
export interface ParsedCronField {
  type: 'any' | 'specific' | 'range' | 'step' | 'list' | 'last' | 'weekday' | 'nth'
  values: number[]
  original: string
  description: string
}

/** 解析后的 CRON 表达式 */
export interface ParsedCronExpression {
  second: ParsedCronField
  minute: ParsedCronField
  hour: ParsedCronField
  day: ParsedCronField
  month: ParsedCronField
  week: ParsedCronField
  year?: ParsedCronField
  isValid: boolean
  description: string
  nextExecutionTime?: Date
}

/** Quartz 秒、分、时、日、月、周的取值配置（周 SUN=1 ~ SAT=7），第 7 段年份不限取值 */
const QUARTZ_FIELD_CONFIGS: CronFieldConfig[] = [
  CRON_FIELD_CONFIGS[CronFieldType.SECOND],
  CRON_FIELD_CONFIGS[CronFieldType.MINUTE],
  CRON_FIELD_CONFIGS[CronFieldType.HOUR],
  CRON_FIELD_CONFIGS[CronFieldType.DAY],
  CRON_FIELD_CONFIGS[CronFieldType.MONTH],
  {
    ...CRON_FIELD_CONFIGS[CronFieldType.WEEK],
    min: 1,
    names: Object.fromEntries(
      ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((name, i) => [name, i + 1])
    )
  }
]
const QUARTZ_DAY_OF_MONTH = 3
const QUARTZ_DAY_OF_WEEK = 5

/** 按 Java Integer.parseInt 解析整数（同 Java 接受全角等 BMP 内的 Unicode 十进制数字） */
function parseQuartzInt(text: string): number {
  const negative = text.startsWith('-')
  const digits = text.replace(/^[+-]/, '')
  let value = 0
  for (const char of digits) {
    const code = char.codePointAt(0)!
    if (code > 65_535 || !/\p{Nd}/u.test(char)) {
      throw new Error(`非法数字：${text}`)
    }
    // Unicode 十进制数字按 0-9 连续编码，向前找到所在区段的起点即可得到数值
    let zero = code
    while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--
    value = value * 10 + ((code - zero) % 10)
  }
  if (!digits || value > 2_147_483_647 + (negative ? 1 : 0)) {
    throw new Error(`非法数字：${text}`)
  }
  return negative ? -value : value
}

/** 同 Java String.trim：去掉首尾编码不大于空格的字符 */
function trimQuartzField(field: string) {
  let start = 0
  let end = field.length
  while (start < end && field.codePointAt(start)! <= 32) start++
  while (end > start && field.codePointAt(end - 1)! <= 32) end--
  return field.slice(start, end)
}

/** 按 Quartz 规则拆分字段，英文统一转大写 */
function splitQuartzFields(expression: string): string[] {
  return expression
    .toUpperCase()
    .split(/[\t ]+/)
    .filter(Boolean)
    .map((field) => trimQuartzField(field))
}

/** 校验 # 后的第几周（1-5） */
function checkQuartzNth(text: string) {
  const nth = parseQuartzInt(text)
  if (nth < 1 || nth > 5) {
    throw new Error('# 后须为 1-5')
  }
}

/** 校验步长上限，年份不限 */
function checkQuartzIncrement(increment: number, type: number) {
  const config = QUARTZ_FIELD_CONFIGS[type]
  if (config && increment > config.max) {
    throw new Error(`步长超出范围：${increment}`)
  }
}

/** 校验取值范围；年份区间（步长 > 0）不能倒序 */
function checkQuartzRange(value: number, end: number, increment: number, type: number) {
  const config = QUARTZ_FIELD_CONFIGS[type]
  if (config) {
    if (value < config.min || value > config.max || end > config.max) {
      throw new Error(`取值超出范围：${value}`)
    }
  } else if (increment > 0 && (end === -1 ? new Date().getFullYear() + 100 : end) < value) {
    throw new Error('起始年份须小于结束年份')
  }
}

/** 校验数字开头的片段，与 Quartz checkNext 一致 */
function checkQuartzNumber(text: string, type: number) {
  const head = /^\d+/.exec(text)![0]
  const value = parseQuartzInt(head)
  const rest = text.slice(head.length)
  switch (rest[0]) {
    case '-': {
      const end = /^\p{Nd}\d*/u.exec(rest.slice(1))?.[0]
      if (!end) {
        throw new Error('- 后须为数字')
      }
      const after = rest.slice(1 + end.length)
      const endStep = /^\p{Nd}\d*/u.exec(after.slice(1))?.[0]
      if (after[0] === '/' && !endStep) {
        throw new Error('/ 后须为数字')
      }
      checkQuartzRange(
        value,
        parseQuartzInt(end),
        after[0] === '/' ? parseQuartzInt(endStep!) : 1,
        type
      )
      return
    }
    case '#': {
      if (type !== QUARTZ_DAY_OF_WEEK) {
        throw new Error('# 仅用于周')
      }
      checkQuartzNth(rest.slice(1))
      return
    }
    case '/': {
      // Quartz 对一位步长后紧跟的其它字符报错，多位步长后的字符忽略
      const [step, first, more] = /^\/(\p{Nd})(\d*)/u.exec(rest) ?? []
      if (!step || (!more && rest.length > step.length)) {
        throw new Error('/ 后须为数字')
      }
      const increment = parseQuartzInt(first! + more)
      checkQuartzIncrement(increment, type)
      checkQuartzRange(value, -1, increment, type)
      return
    }
    case 'L': {
      if (type !== QUARTZ_DAY_OF_WEEK || value < 1 || value > 7) {
        throw new Error('L 不能用于此处')
      }
      return
    }
    case 'W': {
      if (type !== QUARTZ_DAY_OF_MONTH || value > 31) {
        throw new Error('W 不能用于此处')
      }
      return
    }
    case undefined: {
      checkQuartzRange(value, -1, -1, type)
      return
    }
    default: {
      // Quartz 忽略数字后的其它字符
      checkQuartzRange(value, -1, 0, type)
    }
  }
}

/** 校验逗号分隔后的单个片段，与 Quartz storeExpressionVals 一致 */
function checkQuartzValue(text: string, type: number, noSpec: boolean[]) {
  const char = text[0]!
  if (char >= 'A' && char <= 'Z' && text !== 'L' && text !== 'LW' && !/^L-\d*W?$/.test(text)) {
    // 英文月份、星期：JAN-MAR、MON-FRI、FRI#3、FRIL
    const names = QUARTZ_FIELD_CONFIGS[type]?.names
    if (!names?.[text.slice(0, 3)] || (text[3] === '-' && !names[text.slice(4, 7)])) {
      throw new Error(`非法字符：${text}`)
    }
    if (type === QUARTZ_DAY_OF_WEEK && text[3] === '#') {
      checkQuartzNth(text.slice(4))
    }
    return
  }
  if (char === '?') {
    if (text.length > 2 || (type !== QUARTZ_DAY_OF_MONTH && type !== QUARTZ_DAY_OF_WEEK)) {
      throw new Error('? 仅用于日或周')
    }
    noSpec[type] = true
    return
  }
  if (char === '*' || char === '/') {
    if (text === '/') {
      throw new Error('/ 后须为数字')
    }
    const index = char === '*' ? 1 : 0
    if (text.length > 1 && text[index] === '/') {
      checkQuartzIncrement(parseQuartzInt(text.slice(index + 1)), type)
    }
    return
  }
  if (char === 'L') {
    if (type < QUARTZ_DAY_OF_MONTH) {
      throw new Error('L 不能用于秒、分、时')
    }
    if (
      type === QUARTZ_DAY_OF_MONTH &&
      text.startsWith('L-') &&
      (text === 'L-' || parseQuartzInt(`0${text.slice(2).replace('W', '')}`) > 30)
    ) {
      throw new Error('L- 偏移须为 0-30')
    }
    return
  }
  if (char >= '0' && char <= '9') {
    checkQuartzNumber(text, type)
    return
  }
  throw new Error(`非法字符：${char}`)
}

/**
 * 按 Quartz 2.5.2 CronExpression.isValidExpression 校验 CRON 表达式
 *
 * 用于提交给后端 Quartz 调度的表达式（如 IoT 定时触发）；CronUtils.validate 仍是 parse / 描述使用的宽松格式检查
 */
export function isValidQuartzCron(expression: string): boolean {
  const noSpec: boolean[] = []
  try {
    const fields = splitQuartzFields(expression)
    if (fields.length < 6 || fields.length > 7) {
      return false
    }
    for (const [type, field] of fields.entries()) {
      if (
        type === QUARTZ_DAY_OF_WEEK &&
        ((field.includes('L') && field.length > 1 && field.includes(',')) ||
          field.indexOf('#') !== field.lastIndexOf('#'))
      ) {
        return false
      }
      for (const text of field.split(',')) {
        if (text) {
          checkQuartzValue(text, type, noSpec)
        }
      }
    }
  } catch {
    return false
  }
  // 日、周有且只有一个为 ?
  return Boolean(noSpec[QUARTZ_DAY_OF_MONTH]) !== Boolean(noSpec[QUARTZ_DAY_OF_WEEK])
}

/** 解析后的触发规则，各字段为升序取值，周按 Quartz 的 1-7 对应周日到周六 */
interface QuartzCron {
  byDay: boolean // 按日触发
  byWeek: boolean // 按周触发；与 byDay 同时为 true 时，任一命中即触发
  days: number[] // 正数为日期，0 和负数从月末倒数，如 L 为 0、L-3 为 -3
  hours: number[]
  minutes: number[]
  months: number[]
  seconds: number[]
  weekLast: boolean // 当月最后一个周几，如 6L
  weekNth: number // 当月第几个周几，如 6#2；0 为不限
  weeks: number[]
  workdays: number[] // W 的目标日，如 15W、LW，取值含义同 days
  years: number[]
}

const QUARTZ_YEAR_CONFIG: CronFieldConfig = {
  ...CRON_FIELD_CONFIGS[CronFieldType.YEAR],
  max: new Date().getFullYear() + 100
} // Quartz 只计算到 100 年后
const QUARTZ_YEAR_COUNT = QUARTZ_YEAR_CONFIG.max - QUARTZ_YEAR_CONFIG.min + 1
const QUARTZ_WEEK_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const QUARTZ_LIST_LIMIT = 12 // 描述中最多逐个列出的分、秒、年数量

/** 标准五段的周几（0-6 为周日到周六，7 也是周日）换成 Quartz 的 1-7，超出范围的保留原值 */
function toQuartzWeek(text: string): number {
  const week = Number(text)
  return week > 7 ? week : (week % 7) + 1
}

/** 转换标准五段的周字段，步长等后缀保持不变 */
function toQuartzWeekField(field: string): string {
  return field
    .split(',')
    .map((item) =>
      item.replace(/^(\d+)(?:-(\d+))?/, (_, start: string, end?: string) => {
        if (!end) {
          return `${toQuartzWeek(start)}`
        }
        // 0-7 首尾都是周日，表示整周
        const last = Number(start) === 0 && Number(end) === 7 ? 7 : toQuartzWeek(end)
        return `${toQuartzWeek(start)}-${last}`
      })
    )
    .join(',')
}

/** 展开已通过校验的字段，返回范围内的升序取值；日字段的 L、W 由 parseQuartzDays 处理 */
function expandQuartzField(field: string, type: number): number[] {
  const { min, max, names } = QUARTZ_FIELD_CONFIGS[type] ?? QUARTZ_YEAR_CONFIG
  const size = max - min + 1
  const values = new Set<number>()
  for (const item of field.split(',')) {
    let text = item
    if (/^[A-Z]{3}/.test(item)) {
      // 英文名称换成数字，Quartz 忽略名称后的步长
      const end = item[3] === '-' ? `-${names?.[item.slice(4, 7)]}` : ''
      text = `${names?.[item.slice(0, 3)]}${end}`
    } else if (type === QUARTZ_DAY_OF_WEEK && item.startsWith('L')) {
      text = '7' // 周字段以 L 开头时都是周六
    }
    let first = min
    let last = max
    let increment = 1
    if (/^[*/]/.test(text)) {
      const step = /^\*?\/(.+)$/.exec(text)?.[1]
      increment = step ? Math.max(parseQuartzInt(step), 1) : 1
    } else {
      const range = /^(\d+)(?:-(\p{Nd}\d*))?(?:\/(\p{Nd}\d*))?/u.exec(text)
      if (!range) {
        continue
      }
      const [, start, end, step] = range
      first = parseQuartzInt(start!)
      last = end ? parseQuartzInt(end) : max
      if (step) {
        increment = parseQuartzInt(step)
      }
      // 单个取值，或步长为 0 时只取起始值
      if ((!end && !step) || increment === 0) {
        last = first
        increment = 1
      }
    }
    // 结束值小于起始值时跨周期，如 22-2 点、周六到周一；年份倒序不能通过校验
    const offset = last < first ? size : 0
    const stop = Math.min(last, max) + offset
    for (let value = first; value <= stop; value += increment) {
      values.add(value > max ? value - offset : value)
    }
  }
  return Array.from({ length: size }, (_, index) => min + index).filter((value) =>
    values.has(value)
  )
}

/** 解析日字段，区分普通日期和 W 的目标日 */
function parseQuartzDays(field: string): Pick<QuartzCron, 'days' | 'workdays'> {
  const items: string[] = []
  const lastDays: number[] = []
  const workdays: number[] = []
  for (const item of field.split(',')) {
    const last = /^L(?:-(\d*))?/.exec(item)
    const workday = /^(\d+)W/.exec(item)
    if (last) {
      const values = item.endsWith('W') ? workdays : lastDays
      values.push(0 - Number(last[1] ?? 0))
    } else if (workday) {
      const value = parseQuartzInt(workday[1]!)
      // 0W 能通过校验，但没有对应日期
      if (value > 0) {
        workdays.push(value)
      }
    } else {
      items.push(item)
    }
  }
  return {
    days: [...expandQuartzField(items.join(','), QUARTZ_DAY_OF_MONTH), ...lastDays],
    workdays
  }
}

/** 判断六、七段的日和周是否都为 ?，Quartz 只允许其中一个为 ? */
function isQuartzDateMissing(fields: string[]): boolean {
  return (
    fields.length > 5 &&
    [fields[QUARTZ_DAY_OF_MONTH]!, fields[QUARTZ_DAY_OF_WEEK]!].every((field) =>
      field.split(',').some((item) => item.startsWith('?'))
    )
  )
}

/** 日、周字段含 ? 时不限定，按 * 处理 */
function normalizeQuartzDateField(field: string): string {
  return field.split(',').some((item) => item.startsWith('?')) ? '*' : field
}

/**
 * 解析 Quartz 六、七段或标准五段（分 时 日 月 周）表达式，无效或没有可用取值时返回 null
 *
 * @param loose 六、七段是否允许日、周都不写 ?，仅用于生成描述
 */
function parseQuartzCron(expression: string, loose = false): null | QuartzCron {
  if (typeof expression !== 'string') {
    return null
  }
  let fields = splitQuartzFields(expression)
  const isStandard = fields.length === 5
  if (isStandard) {
    // 五段只支持数字写法，不支持英文月份、星期
    if (fields.some((field) => !/^[\d#*,/?LW-]+$/.test(field))) {
      return null
    }
    fields = ['0', ...fields.slice(0, 4), toQuartzWeekField(fields[4]!)]
  } else if (
    loose ? fields.length < 6 || isQuartzDateMissing(fields) : !isValidQuartzCron(expression)
  ) {
    return null
  }
  const time = fields.slice(0, 3)
  const day = normalizeQuartzDateField(fields[QUARTZ_DAY_OF_MONTH]!)
  const month = fields[4]!
  const week = normalizeQuartzDateField(fields[QUARTZ_DAY_OF_WEEK]!)
  const years = fields.slice(6)
  const byWeek = week !== '*'
  const byDay = day !== '*' || !byWeek
  // 只有五段可以同时限定日和周；日、周分开校验，避免 Quartz 要求其中一个为 ?
  if (
    (!isStandard && byDay && byWeek) ||
    !isValidQuartzCron([...time, day, month, '?', ...years].join(' ')) ||
    !isValidQuartzCron([...time, '?', month, week, ...years].join(' '))
  ) {
    return null
  }
  // L、# 只有紧跟单个周几时才限定当月第几个，1-5L、MON-FRI#2 仍是普通范围
  const weekItems = week.split(',')
  const nth = weekItems
    .map((item) => /^(?:\d+|[A-Z]{3})#(.+)$/.exec(item)?.[1])
    .find((text) => text !== undefined)
  const cron: QuartzCron = {
    ...parseQuartzDays(day),
    byDay,
    byWeek,
    hours: expandQuartzField(fields[2]!, 2),
    minutes: expandQuartzField(fields[1]!, 1),
    months: expandQuartzField(month, 4),
    seconds: expandQuartzField(fields[0]!, 0),
    weekLast: weekItems.some((item) => /^(?:\d+|[A-Z]{3})L/.test(item)),
    weekNth: nth ? parseQuartzInt(nth) : 0,
    weeks: expandQuartzField(week, QUARTZ_DAY_OF_WEEK),
    years: expandQuartzField(years[0] ?? '*', 6)
  }
  // 只有逗号、周几越界等写法能通过校验，但没有可用取值
  const isEmpty =
    [cron.seconds, cron.minutes, cron.hours, cron.months].some((values) => values.length === 0) ||
    (byDay && cron.days.length === 0 && cron.workdays.length === 0) ||
    (byWeek && cron.weeks.length === 0)
  return isEmpty ? null : cron
}

/** 获取日期所在月份的天数 */
function getMonthLastDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
}

/** 获取 W 目标日在日期所在月份最近的工作日，不跨月 */
function getNearestWorkday(date: Date, day: number): number {
  const weekDay = new Date(date.getFullYear(), date.getMonth(), day).getDay()
  if (weekDay === 6) {
    return day === 1 ? 3 : day - 1
  }
  if (weekDay === 0) {
    return day === getMonthLastDay(date) ? day - 2 : day + 1
  }
  return day
}

/** 查找日期所在月份由 W 触发的日期，没有时返回 0；start 为 W 目标日的查找起点 */
function findQuartzWorkday(cron: QuartzCron, date: Date, start: Date): number {
  const lastDay = getMonthLastDay(date)
  const targets = cron.workdays
    .map((value) => (value > 0 ? value : lastDay + value))
    .filter(
      (value) =>
        value > 0 &&
        value <= lastDay &&
        new Date(date.getFullYear(), date.getMonth(), value) >= start
    )
  // Quartz 只取最近的目标日，调整后的日期已过去时，本月其余 W 也不再触发
  return targets.length > 0 ? getNearestWorkday(date, Math.min(...targets)) : 0
}

/** 判断日期是否命中日或周字段，start 为 W 目标日的查找起点 */
function matchQuartzDate(cron: QuartzCron, date: Date, start: Date): boolean {
  const day = date.getDate()
  const lastDay = getMonthLastDay(date)
  if (
    cron.byDay &&
    (cron.days.some((value) => (value > 0 ? value : lastDay + value) === day) ||
      findQuartzWorkday(cron, date, start) === day)
  ) {
    return true
  }
  if (!cron.byWeek) {
    return false
  }
  const week = date.getDay() + 1
  if (cron.weekLast) {
    return week === cron.weeks[0] && day + 7 > lastDay
  }
  if (cron.weekNth) {
    return week === cron.weeks[0] && Math.ceil(day / 7) === cron.weekNth
  }
  return cron.weeks.includes(week)
}

/** 取值在周期内均匀分布时返回间隔，否则返回 0；如分钟 0/15 为 15，0/45 为 0 */
function getQuartzInterval(values: number[], size: number): number {
  const interval = size / values.length
  const even = values.every((value, index) => value === values[0]! + index * interval)
  return values.length > 1 && even ? interval : 0
}

/** 描述执行间隔，不能用单一间隔概括时返回空串 */
function describeQuartzInterval(cron: QuartzCron): string {
  const units = [
    { cycle: '每天', label: '小时', size: 24, values: cron.hours },
    { cycle: '每小时', label: '分钟', size: 60, values: cron.minutes },
    { cycle: '每分钟', label: '秒', size: 60, values: cron.seconds }
  ]
  const index = units.findIndex((item) => item.values.length < item.size)
  if (index === -1) {
    return '每秒'
  }
  // 更小的单位有多个取值时，一个周期内会执行多次
  if (units.slice(index + 1).some((item) => item.values.length > 1)) {
    return ''
  }
  const unit = units[index]!
  if (unit.values.length === 1) {
    return unit.cycle
  }
  const interval = getQuartzInterval(unit.values, unit.size)
  return interval ? `每 ${interval} ${unit.label}` : ''
}

/** 描述分钟或秒的取值，逐个列出时加上 prefix，取值过多时返回空串 */
function describeQuartzValues(values: number[], unit: '分' | '秒', prefix = ''): string {
  const label = unit === '分' ? '分钟' : unit
  if (values.length === 60) {
    return `每${label}`
  }
  const interval = values[0] === 0 ? getQuartzInterval(values, 60) : 0
  if (interval) {
    return `每 ${interval} ${label}`
  }
  return values.length > QUARTZ_LIST_LIMIT ? '' : `${prefix}${values.join('、')} ${unit}`
}

/** 描述时、分、秒，不能准确简述时返回空串 */
function describeQuartzTime(cron: QuartzCron, prefix: string): string {
  const { hours, minutes, seconds } = cron
  const minute = minutes[0]!
  const second = seconds[0]!
  if (hours.length === 24 && minutes.length === 60) {
    return seconds.length === 1 && second === 0
      ? '每分钟'
      : describeQuartzValues(seconds, '秒', '每分钟 ')
  }
  if (seconds.length > 1) {
    return ''
  }
  const interval = hours[0] === 0 ? getQuartzInterval(hours, 24) : 0
  if (minutes.length > 1) {
    if (second > 0) {
      return ''
    }
    if (hours.length === 24) {
      return describeQuartzValues(minutes, '分', '每小时 ')
    }
    const text = interval ? '' : describeQuartzValues(minutes, '分')
    return text && `${prefix}${hours.join('、')} 点，${text}`
  }
  if (hours.length === 24) {
    if (minute === 0 && second === 0) {
      return '每小时整点'
    }
    return `每小时 ${minute} 分${second > 0 ? ` ${second} 秒` : ''}`
  }
  if (hours.length > 1 && minute === 0 && second === 0) {
    return interval ? `每 ${interval} 小时` : `${prefix}${hours.join('、')} 点`
  }
  const times = hours.map((hour) =>
    [hour, minute, ...(second > 0 ? [second] : [])]
      .map((value) => String(value).padStart(2, '0'))
      .join(':')
  )
  return `${times.length > 1 ? prefix : ''}${times.join('、')}`
}

/** 描述周字段，包含整周时返回空串 */
function describeQuartzWeek(cron: QuartzCron): string {
  const names = cron.weeks.map((week) => QUARTZ_WEEK_NAMES[week - 1])
  if (cron.weekLast) {
    return `每月最后一个${names[0]}`
  }
  if (cron.weekNth) {
    return `每月第 ${cron.weekNth} 个${names[0]}`
  }
  switch (cron.weeks.join(',')) {
    case '1,2,3,4,5,6,7': {
      return ''
    }
    case '1,7': {
      return '周末'
    }
    case '2,3,4,5,6': {
      return '工作日'
    }
    default: {
      return `每${names.join('、')}`
    }
  }
}

/** 描述单个日期，0 和负数从月末倒数 */
function describeMonthDay(value: number): string {
  if (value > 0) {
    return `${value} 日`
  }
  return value === 0 ? '最后一天' : `倒数第 ${1 - value} 天`
}

/** 描述日字段，包含每一天时返回空串 */
function describeQuartzDay(cron: QuartzCron): string {
  const dates = cron.days.filter((value) => value > 0)
  if (dates.length === 31) {
    return ''
  }
  const texts = [
    ...cron.days.filter((value) => value <= 0).map((value) => describeMonthDay(value)),
    ...cron.workdays.map((value) => `${describeMonthDay(value)}最近的工作日`)
  ]
  if (dates.length > 0) {
    texts.unshift(`${dates.join('、')} 日`)
  }
  const description = texts.join('、')
  return /^\d/.test(description) ? `每月 ${description}` : `每月${description}`
}

/** 描述日和周，不限日期时返回空串 */
function describeQuartzDate(cron: QuartzCron): string {
  const texts: string[] = []
  if (cron.byDay) {
    texts.push(describeQuartzDay(cron))
  }
  if (cron.byWeek) {
    texts.push(describeQuartzWeek(cron))
  }
  return texts.includes('') ? '' : texts.join('或')
}

/** 生成触发规则的可读描述，不能准确简述时返回空串 */
function describeQuartzCron(cron: QuartzCron): string {
  const { months, years } = cron
  const date = describeQuartzDate(cron)
  const time = describeQuartzTime(cron, date ? '' : '每天 ')
  const limitYear = years.length < QUARTZ_YEAR_COUNT
  if (!time || (limitYear && (years.length === 0 || years.length > QUARTZ_LIST_LIMIT))) {
    return ''
  }
  const month = months.length < 12 ? `${months.join('、')} 月` : ''
  const year = limitYear ? `${years.join('、')} 年` : ''
  return [time, date, month, year].filter(Boolean).join(' ')
}

/** CRON 表达式工具类 */
export const CronUtils = {
  /** 验证 CRON 表达式格式（宽松字符检查，供 parse / 描述使用；提交 Quartz 前请用 isValidQuartzCron） */
  validate(cronExpression: string): boolean {
    if (!cronExpression || typeof cronExpression !== 'string') {
      return false
    }

    const parts = cronExpression.trim().split(/\s+/)

    // 支持 5-7 个字段的 CRON 表达式
    if (parts.length < 5 || parts.length > 7) {
      return false
    }

    // 基本格式验证
    const cronRegex = /^[\d#*,/?LW-]+$/
    return !isQuartzDateMissing(parts) && parts.every((part) => cronRegex.test(part))
  },

  /** 解析单个 CRON 字段 */
  parseField(
    fieldValue: string,
    fieldType: CronFieldType,
    config: CronFieldConfig
  ): ParsedCronField {
    const field: ParsedCronField = {
      type: 'any',
      values: [],
      original: fieldValue,
      description: ''
    }

    // 处理特殊字符
    if (fieldValue === '*' || fieldValue === '?') {
      field.type = 'any'
      field.description = `每${config.label}`
      return field
    }

    // 处理最后一天 (L)
    if (fieldValue === 'L' && fieldType === CronFieldType.DAY) {
      field.type = 'last'
      field.description = '每月最后一天'
      return field
    }

    // 处理范围 (-)
    if (fieldValue.includes('-')) {
      const [start, end] = fieldValue.split('-').map(Number)
      if (!Number.isNaN(start) && !Number.isNaN(end) && start >= config.min && end <= config.max) {
        field.type = 'range'
        field.values = Array.from({ length: end - start + 1 }, (_, i) => start + i)
        field.description = `${config.label} ${start}-${end}`
      }
      return field
    }

    // 处理步长 (/)
    if (fieldValue.includes('/')) {
      const [base, step] = fieldValue.split('/')
      const stepNum = Number(step)
      if (!Number.isNaN(stepNum) && stepNum > 0) {
        field.type = 'step'
        if (base === '*') {
          field.description = `每 ${stepNum} ${config.label}`
        } else {
          const startNum = Number(base)
          field.description = `从 ${startNum} 开始每 ${stepNum} ${config.label}`
        }
      }
      return field
    }

    // 处理列表 (,)
    if (fieldValue.includes(',')) {
      const values = fieldValue
        .split(',')
        .map(Number)
        .filter((n) => !Number.isNaN(n))
      if (values.length > 0) {
        field.type = 'list'
        field.values = values
        field.description = `${config.label} ${values.join(',')}`
      }
      return field
    }

    // 处理具体数值
    const numValue = Number(fieldValue)
    if (!Number.isNaN(numValue) && numValue >= config.min && numValue <= config.max) {
      field.type = 'specific'
      field.values = [numValue]
      field.description = `${config.label} ${numValue}`
    }

    return field
  },

  /** 解析完整的 CRON 表达式 */
  parse(cronExpression: string): ParsedCronExpression {
    const result: ParsedCronExpression = {
      second: {
        type: 'any',
        values: [],
        original: '*',
        description: '每秒'
      },
      minute: {
        type: 'any',
        values: [],
        original: '*',
        description: '每分'
      },
      hour: {
        type: 'any',
        values: [],
        original: '*',
        description: '每时'
      },
      day: {
        type: 'any',
        values: [],
        original: '*',
        description: '每日'
      },
      month: {
        type: 'any',
        values: [],
        original: '*',
        description: '每月'
      },
      week: {
        type: 'any',
        values: [],
        original: '?',
        description: '任意周'
      },
      isValid: false,
      description: ''
    }

    if (!this.validate(cronExpression)) {
      result.description = '无效的 CRON 表达式'
      return result
    }

    const parts = cronExpression.trim().split(/\s+/)
    const fieldTypes = [
      CronFieldType.SECOND,
      CronFieldType.MINUTE,
      CronFieldType.HOUR,
      CronFieldType.DAY,
      CronFieldType.MONTH,
      CronFieldType.WEEK
    ]

    // 如果只有5个字段，则第一个字段是分钟
    const startIndex = parts.length === 5 ? 1 : 0
    if (startIndex === 1) {
      // 五段没有秒，固定在第 0 秒触发
      result.second = this.parseField(
        '0',
        CronFieldType.SECOND,
        CRON_FIELD_CONFIGS[CronFieldType.SECOND]
      )
    }

    for (let i = 0; i < parts.length; i++) {
      const fieldType = fieldTypes[i + startIndex]
      if (fieldType && CRON_FIELD_CONFIGS[fieldType]) {
        const config = CRON_FIELD_CONFIGS[fieldType]
        result[fieldType] = this.parseField(parts[i], fieldType, config)
      }
    }

    // 处理年份字段（如果存在）
    if (parts.length === 7) {
      const yearConfig = CRON_FIELD_CONFIGS[CronFieldType.YEAR]
      result.year = this.parseField(parts[6], CronFieldType.YEAR, yearConfig)
    }

    result.isValid = true
    result.description = this.format(cronExpression)

    return result
  },

  /** 生成 CRON 表达式的可读描述 */
  generateDescription(parsed: ParsedCronExpression): string {
    const parts: string[] = []

    // 构建时间部分描述
    if (parsed.hour.type === 'specific' && parsed.minute.type === 'specific') {
      const hour = parsed.hour.values[0]
      const minute = parsed.minute.values[0]
      parts.push(`${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`)
    } else if (parsed.hour.type === 'specific') {
      parts.push(`每天 ${parsed.hour.values[0]} 点`)
    } else if (
      parsed.minute.type === 'specific' &&
      parsed.minute.values[0] === 0 &&
      parsed.hour.type === 'any'
    ) {
      parts.push('每小时整点')
    } else if (parsed.minute.type === 'step') {
      const step = parsed.minute.original.split('/')[1]
      parts.push(`每 ${step} 分钟`)
    } else if (parsed.hour.type === 'step') {
      const step = parsed.hour.original.split('/')[1]
      parts.push(`每 ${step} 小时`)
    }

    // 构建日期部分描述
    if (parsed.day.type === 'specific') {
      parts.push(`每月 ${parsed.day.values[0]} 日`)
    } else if (parsed.week.type === 'specific') {
      const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
      const weekDay = parsed.week.values[0]
      if (weekDay >= 0 && weekDay <= 6) {
        parts.push(`每${weekNames[weekDay]}`)
      }
    } else if (parsed.week.type === 'range') {
      parts.push('工作日')
    }

    // 构建月份部分描述
    if (parsed.month.type === 'specific') {
      parts.push(`${parsed.month.values[0]} 月`)
    }

    return parts.length > 0 ? parts.join(' ') : '自定义时间规则'
  },

  /** 格式化 CRON 表达式为可读文本，无效或不能准确简述时返回原文 */
  format(cronExpression: string): string {
    const cron = parseQuartzCron(cronExpression, true)
    return (cron && describeQuartzCron(cron)) || cronExpression || ''
  },

  /** 计算 CRON 表达式的下次执行时间（浏览器时区），无效或不再执行时返回 null */
  getNextExecutionTime(cronExpression: string, fromDate?: Date): Date | null {
    const cron = parseQuartzCron(cronExpression)
    if (!cron) {
      return null
    }
    // 从下一秒开始；分、秒按时间戳进位，避免夏令时回拨的重复小时退回前一次
    const from = new Date(fromDate ?? new Date()).getTime()
    let time = new Date((Math.floor(from / 1000) + 1) * 1000)
    // 当天已没有执行时刻时，从次日查找 W 目标日
    const lastTime = new Date(time)
    lastTime.setHours(cron.hours.at(-1)!, cron.minutes.at(-1)!, cron.seconds.at(-1)!, 0)
    const hasTimeLeft = lastTime >= time
    const start = new Date(
      time.getFullYear(),
      time.getMonth(),
      time.getDate() + (hasTimeLeft ? 0 : 1)
    )
    // Quartz 在起算当月顺延到 W 的日期时沿用起算时刻；没有时日期为 0，落在上月，不会命中
    const workdayTime = new Date(time)
    workdayTime.setDate(hasTimeLeft ? findQuartzWorkday(cron, time, start) : 0)
    // 从年到秒逐级查找，未命中则进位并重置更小的单位
    while (time.getFullYear() <= QUARTZ_YEAR_CONFIG.max) {
      const year = time.getFullYear()
      const month = time.getMonth()
      const hour = time.getHours()
      const minute = time.getMinutes()
      const second = time.getSeconds()
      const nextMinute = cron.minutes.find((value) => value >= minute)
      const nextSecond = cron.seconds.find((value) => value >= second)
      if (!cron.years.includes(year)) {
        time = new Date(year + 1, 0, 1)
      } else if (!cron.months.includes(month + 1)) {
        time = new Date(year, month + 1, 1)
      } else if (!matchQuartzDate(cron, time, start)) {
        time = new Date(year, month, time.getDate() + 1)
        if (time.toDateString() === workdayTime.toDateString()) {
          time = new Date(workdayTime)
        }
      } else if (!cron.hours.includes(hour) || nextMinute === undefined) {
        time.setHours(hour + 1, 0, 0, 0)
      } else if (nextMinute > minute) {
        time = new Date(time.getTime() + ((nextMinute - minute) * 60 - second) * 1000)
      } else if (nextSecond === undefined) {
        time = new Date(time.getTime() + (60 - second) * 1000)
      } else {
        return new Date(time.getTime() + (nextSecond - second) * 1000)
      }
    }
    return null
  },

  /** 获取 CRON 表达式的执行频率描述 */
  getFrequencyDescription(cronExpression: string): string {
    const cron = parseQuartzCron(cronExpression)
    if (!cron) {
      return '无效表达式'
    }
    const interval = describeQuartzInterval(cron)
    if (
      !interval ||
      cron.months.length < 12 ||
      cron.years.length < QUARTZ_YEAR_COUNT ||
      (cron.byDay && cron.byWeek)
    ) {
      return '按计划执行'
    }
    if (!describeQuartzDate(cron)) {
      return `${interval}执行`
    }
    // 限定日期时，只概括当天执行一次的规则
    if (interval !== '每天') {
      return '按计划执行'
    }
    return cron.byDay || cron.weekLast || cron.weekNth ? '每月执行' : '每周执行'
  }
}
