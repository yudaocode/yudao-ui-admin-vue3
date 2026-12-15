import dayjs from 'dayjs'
import type { TableColumnCtx } from 'element-plus'

/**
 * 日期快捷选项适用于 el-date-picker
 */
export const defaultShortcuts = [
  {
    text: '今天',
    value: () => {
      const date = dayjs()
      return [date.startOf('day').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '昨天',
    value: () => {
      const date = dayjs().subtract(1, 'day')
      return [date.startOf('day').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '最近七天',
    value: () => {
      const date = dayjs()
      // 包含今天在内，共 7 个自然日
      return [date.subtract(6, 'day').startOf('day').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '最近 30 天',
    value: () => {
      const date = dayjs()
      // 包含今天在内，共 30 个自然日
      return [date.subtract(29, 'day').startOf('day').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '本月',
    value: () => {
      const date = dayjs()
      return [date.startOf('month').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '今年',
    value: () => {
      const date = dayjs()
      return [date.startOf('year').toDate(), date.endOf('day').toDate()]
    }
  }
]

/**
 * 格式化日期，默认只展示日期
 *
 * @param time 时间，支持 Date、字符串、时间戳、dayjs；数字 0 是合法时间戳
 * @param format 格式，如 `YYYY-MM`、`YYYY-MM-DD HH:mm`
 * @param emptyText 空值、空串和无法解析的输入返回的文案
 */
export function formatDate(time?: dayjs.ConfigType, format = 'YYYY-MM-DD', emptyText = ''): string {
  if (time === undefined || time === null || time === '') {
    return emptyText
  }
  const date = dayjs(time)
  return date.isValid() ? date.format(format) : emptyText
}

/**
 * 格式化日期时间，展示到秒
 *
 * @param time 时间，规则同 formatDate
 * @param emptyText 空值、空串和无法解析的输入返回的文案
 */
export function formatDateTime(time?: dayjs.ConfigType, emptyText = ''): string {
  return formatDate(time, 'YYYY-MM-DD HH:mm:ss', emptyText)
}

/**
 * 格式化起止日期，用「 至 」连接；起止都为空时返回空串
 *
 * @param start 开始时间，规则同 formatDate
 * @param end 结束时间，规则同 formatDate
 * @param format 格式，默认 `YYYY-MM-DD`
 */
export function formatDateRangeText(
  start?: dayjs.ConfigType,
  end?: dayjs.ConfigType,
  format = 'YYYY-MM-DD'
): string {
  const startText = formatDate(start, format)
  const endText = formatDate(end, format)
  return startText || endText ? `${startText} 至 ${endText}` : ''
}

/**
 * 获取当前的日期+时间
 */
export function getNowDateTime() {
  return dayjs()
}

/**
 * 将时间转换为 `几秒前`、`几分钟前`、`几小时前`、`几天前`
 * @param param 当前时间，new Date() 格式或者字符串时间格式
 * @param format 需要转换的时间格式字符串
 * @description param 10秒：  10 * 1000
 * @description param 1分：   60 * 1000
 * @description param 1小时： 60 * 60 * 1000
 * @description param 24小时：60 * 60 * 24 * 1000
 * @description param 3天：   60 * 60* 24 * 1000 * 3
 * @returns 返回拼接后的时间字符串
 */
export function formatRelativeTime(param: string | Date, format = 'YYYY-MM-DD HH:mm:ss'): string {
  // 传入格式处理、存储转换值
  let t: any, s: number
  // 获取js 时间戳
  let time: number = new Date().getTime()
  // 是否是对象
  typeof param === 'string' || 'object' ? (t = new Date(param).getTime()) : (t = param)
  // 当前时间戳 - 传入时间戳
  time = Number.parseInt(`${time - t}`)
  if (time < 10000) {
    // 10秒内
    return '刚刚'
  } else if (time < 60000 && time >= 10000) {
    // 超过10秒少于1分钟内
    s = Math.floor(time / 1000)
    return `${s}秒前`
  } else if (time < 3600000 && time >= 60000) {
    // 超过1分钟少于1小时
    s = Math.floor(time / 60000)
    return `${s}分钟前`
  } else if (time < 86400000 && time >= 3600000) {
    // 超过1小时少于24小时
    s = Math.floor(time / 3600000)
    return `${s}小时前`
  } else if (time < 259200000 && time >= 86400000) {
    // 超过1天少于3天内
    s = Math.floor(time / 86400000)
    return `${s}天前`
  } else {
    // 超过3天
    const date = typeof param === 'string' || 'object' ? new Date(param) : param
    return formatDate(date, format)
  }
}

/**
 * 将毫秒时长转换成时间字符串。例如说，xx 分钟
 *
 * @param ms 毫秒
 * @returns {string} 字符串
 */
export function formatDuration(ms: number): string {
  const day = Math.floor(ms / (24 * 60 * 60 * 1000))
  const hour = Math.floor(ms / (60 * 60 * 1000) - day * 24)
  const minute = Math.floor(ms / (60 * 1000) - day * 24 * 60 - hour * 60)
  const second = Math.floor(ms / 1000 - day * 24 * 60 * 60 - hour * 60 * 60 - minute * 60)
  if (day > 0) {
    return day + ' 天' + hour + ' 小时 ' + minute + ' 分钟'
  }
  if (hour > 0) {
    return hour + ' 小时 ' + minute + ' 分钟'
  }
  if (minute > 0) {
    return minute + ' 分钟'
  }
  if (second > 0) {
    return second + ' 秒'
  } else {
    return 0 + ' 秒'
  }
}

/**
 * 将秒数格式化为 mm:ss（分钟累计，不进位到小时），适用于音视频时长、倒计时等
 *
 * @param seconds 秒数；空值和非有限值返回空串，0 返回 00:00
 */
export function formatSeconds(seconds?: number | null): string {
  if (seconds === undefined || seconds === null || !Number.isFinite(seconds)) {
    return ''
  }
  const s = Math.max(0, Math.floor(seconds))
  const mm = Math.floor(s / 60)
    .toString()
    .padStart(2, '0')
  const ss = (s % 60).toString().padStart(2, '0')
  return `${mm}:${ss}`
}

/**
 * 格式化毫秒耗时：不足 1 秒显示整数毫秒（120 ms），否则按秒保留 2 位小数（1.00 s）
 *
 * @param ms 毫秒；空值和非有限值返回空串，0 返回 0 ms
 */
export function formatMsDuration(ms?: number | null): string {
  if (ms === undefined || ms === null || !Number.isFinite(ms)) {
    return ''
  }
  const rounded = Math.round(ms)
  return rounded < 1000 ? `${rounded} ms` : `${(ms / 1000).toFixed(2)} s`
}

/**
 * element plus 的表格列日期 Formatter 实现，使用 YYYY-MM-DD 格式
 *
 * @param row 行数据
 * @param column 字段
 * @param cellValue 字段值
 */
export function dateColumnFormatter(
  _row: any,
  _column: TableColumnCtx<any>,
  cellValue: any
): string {
  return formatDate(cellValue)
}

/**
 * element plus 的表格列日期时间 Formatter 实现，使用 YYYY-MM-DD HH:mm:ss 格式
 *
 * @param row 行数据
 * @param column 字段
 * @param cellValue 字段值
 */
export function dateTimeColumnFormatter(
  _row: any,
  _column: TableColumnCtx<any>,
  cellValue: any
): string {
  return formatDateTime(cellValue)
}

/**
 * element plus 的表格列耗时 Formatter 实现，0 毫秒显示 0 秒，无耗时为空
 *
 * @param row 行数据
 * @param column 字段
 * @param cellValue 毫秒时长
 */
export function durationColumnFormatter(
  _row: any,
  _column: TableColumnCtx<any>,
  cellValue?: number | null
): string {
  return cellValue === undefined || cellValue === null ? '' : formatDuration(cellValue)
}

/**
 * 设置起始日期，时间为00:00:00
 * @param param 传入日期
 * @returns 带时间00:00:00的日期
 */
export function beginOfDay(param: Date): Date {
  return new Date(param.getFullYear(), param.getMonth(), param.getDate(), 0, 0, 0)
}

/**
 * 设置结束日期，时间为23:59:59
 * @param param 传入日期
 * @returns 带时间23:59:59的日期
 */
export function endOfDay(param: Date): Date {
  return new Date(param.getFullYear(), param.getMonth(), param.getDate(), 23, 59, 59)
}

/**
 * 计算两个日期间隔天数
 * @param param1 日期1
 * @param param2 日期2
 */
export function betweenDay(param1: Date, param2: Date): number {
  param1 = convertDate(param1)
  param2 = convertDate(param2)
  // 计算差值
  return Math.floor((param2.getTime() - param1.getTime()) / (24 * 3600 * 1000))
}

/**
 * 日期计算
 * @param param1 日期
 * @param param2 添加的时间
 */
export function addTime(param1: Date, param2: number): Date {
  param1 = convertDate(param1)
  return new Date(param1.getTime() + param2)
}

/**
 * 日期转换
 * @param param 日期
 */
function convertDate(param: Date | string): Date {
  if (typeof param === 'string') {
    return new Date(param)
  }
  return param
}

/** 判断是否为 Date 对象 */
export function isDate(value: any): value is Date {
  return value instanceof Date
}

/**
 * 指定的两个日期, 是否为同一天
 * @param a 日期 A
 * @param b 日期 B
 */
export function isSameDay(a: dayjs.ConfigType, b: dayjs.ConfigType): boolean {
  if (!a || !b) return false

  const aa = dayjs(a)
  const bb = dayjs(b)
  return aa.year() == bb.year() && aa.month() == bb.month() && aa.date() == bb.date()
}

/**
 * 获取一天的开始时间、截止时间
 * @param date 日期
 * @param days 天数
 */
export function getDayRange(
  date: dayjs.ConfigType,
  days: number
): [dayjs.ConfigType, dayjs.ConfigType] {
  const day = dayjs(date).add(days, 'd')
  return getDateRange(day, day)
}

/**
 * 获取最近 N 天的开始时间、截止时间，截止昨天
 *
 * @param days 天数，1 即昨天
 */
export function getLastNDays(days: number): [string, string] {
  const today = dayjs()
  return getDateRange(today.subtract(days, 'd'), today.subtract(1, 'd'))
}

/** 获取本周一，不随 dayjs 语言的周起始日变化 */
function getWeekStart(today: dayjs.Dayjs): dayjs.Dayjs {
  return today.subtract((today.day() + 6) % 7, 'd')
}

/** 获取从指定日期截止昨天的范围；起始日是今天时截止今天，避免逆序范围 */
function getRangeUntilYesterday(beginDate: dayjs.Dayjs, today: dayjs.Dayjs): [string, string] {
  return getDateRange(beginDate, beginDate.isSame(today, 'd') ? today : today.subtract(1, 'd'))
}

/** 获取本周的开始时间、截止时间，从周一截止昨天 */
export function getThisWeekRange(): [string, string] {
  const today = dayjs()
  return getRangeUntilYesterday(getWeekStart(today), today)
}

/** 获取上周一至上周日的开始时间、截止时间 */
export function getLastWeekRange(): [string, string] {
  const weekStart = getWeekStart(dayjs())
  return getDateRange(weekStart.subtract(7, 'd'), weekStart.subtract(1, 'd'))
}

/** 获取本月的开始时间、截止时间，从月初截止昨天 */
export function getThisMonthRange(): [string, string] {
  const today = dayjs()
  return getRangeUntilYesterday(today.startOf('M'), today)
}

/** 日期范围选择器默认起止时间 */
export const DEFAULT_TIME_RANGE: [Date, Date] = [
  new Date(2000, 0, 1, 0, 0, 0),
  new Date(2000, 0, 1, 23, 59, 59)
]

/**
 * 获取最近1年的开始时间、截止时间
 */
export function getLast1Year(): [string, string] {
  const lastYearDay = dayjs().subtract(1, 'y')
  const yesterday = dayjs().subtract(1, 'd')
  return getDateRange(lastYearDay, yesterday)
}

/**
 * 获取指定日期的开始时间、截止时间
 * @param beginDate 开始日期
 * @param endDate 截止日期
 */
export function getDateRange(
  beginDate: dayjs.ConfigType,
  endDate: dayjs.ConfigType
): [string, string] {
  return [
    dayjs(beginDate).startOf('d').format('YYYY-MM-DD HH:mm:ss'),
    dayjs(endDate).endOf('d').format('YYYY-MM-DD HH:mm:ss')
  ]
}

/**
 * 将日期选择器的起止数组转换为左右闭合的日期时间范围
 *
 * @param dateRange 开始日期、结束日期
 * @returns 开始日期零点至结束日期最后一秒；范围无效时返回 undefined
 */
export function getDateRangeFromArray(
  dateRange?: dayjs.ConfigType[]
): [string, string] | undefined {
  if (dateRange?.length !== 2) {
    return undefined
  }
  const [beginDate, endDate] = dateRange
  if (
    beginDate === undefined ||
    beginDate === null ||
    beginDate === '' ||
    endDate === undefined ||
    endDate === null ||
    endDate === '' ||
    !dayjs(beginDate).isValid() ||
    !dayjs(endDate).isValid()
  ) {
    return undefined
  }
  return getDateRange(beginDate, endDate)
}

/**
 * 获取指定月份的开始时间、截止时间
 *
 * @param month 月份
 * @return 月初零点至月末最后一秒的闭区间
 */
export function getMonthRange(month: dayjs.ConfigType): [string, string] {
  const monthDate = dayjs(month)
  return getDateRange(monthDate.startOf('M'), monthDate.endOf('M'))
}
