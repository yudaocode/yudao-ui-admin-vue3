/**
 * 统计图族的数据整形：瀑布图、关系图、箱线图、K 线图、日历热力图、平行坐标、主题河流、极坐标柱，都是不依赖组件实例的纯函数。
 * 静态数据直接是这里的行；动态数据由 chartData.ts 按字段用途换成同名的行后再整形（同桑基图、矩形树图），两边规则一致。
 * 旭日图与矩形树图同为「路径、数值」的行，直接复用 flowChartData.ts 的 buildTreemapData。
 *
 * 映射严格：每种图只读自己用途名的键（如 K 线只认 open、close、low、high），不按列的先后猜字段；
 * 缺值、非数字、不合法的行按各函数注释跳过或留空，不补 0 冒充数据。
 */
import { toName, toNumber } from './flow-chart-data'

/** 有限数字；其余（NaN、Infinity）为 null */
const toFinite = (value: unknown): number | null => {
  const num = toNumber(value)
  return Number.isFinite(num) ? num : null
}

// ========== 瀑布图 ==========

/** 瀑布图的一行：名称、数值；type 可选，标记期初、合计 */
export interface WaterfallRow {
  name?: unknown
  value?: unknown
  type?: unknown
}

/** 瀑布图的一根柱子：start、end 为柱子两端的累计值 */
export interface WaterfallBar {
  name: string
  kind: 'start' | 'increase' | 'decrease' | 'total' // start 期初（从 0 画到数值）、increase 增加、decrease 减少、total 合计（从 0 画到当前累计）
  change: number // 本行数值：期初为数值本身，增减为变化量，合计为当前累计
  start: number
  end: number
}

const WATERFALL_START_TYPES = new Set(['start', 'begin', '期初', '初始']) // type 列里表示期初、合计的写法（不区分大小写）
const WATERFALL_TOTAL_TYPES = new Set(['total', 'subtotal', 'end', '合计', '小计', '期末', '总计'])

/**
 * 瀑布图的柱子
 *
 * 1. 名称为空的行忽略；
 * 2. type 为 total、合计、小计、期末等的行是合计柱：从 0 画到当前累计，数值列可以为空；
 * 3. type 为 start、期初的行，或开启「首行为期初」时第一个没有 type 的有效行，是期初柱：累计重置为它的数值；
 * 4. 其余行是增减：数值不是数字的行忽略，正数为增加、负数为减少（0 按增加）；
 * 5. 开启「自动追加期末」且最后一根不是合计柱时，在末尾追加一根合计柱，名称为 totalName。
 */
export function buildWaterfallData(
  rows: WaterfallRow[] | null | undefined,
  options: { firstAsStart?: boolean; appendTotal?: boolean; totalName?: string } = {}
): WaterfallBar[] {
  const { firstAsStart = true, appendTotal = true, totalName = '期末' } = options
  const bars: WaterfallBar[] = []
  let running = 0
  for (const row of rows || []) {
    const name = toName(row?.name)
    if (!name) {
      continue
    }
    const type = toName(row?.type).toLowerCase()
    if (WATERFALL_TOTAL_TYPES.has(type)) {
      bars.push({ name, kind: 'total', change: running, start: 0, end: running })
      continue
    }
    const value = toFinite(row?.value)
    if (value === null) {
      continue
    }
    if (WATERFALL_START_TYPES.has(type) || (firstAsStart && !type && bars.length === 0)) {
      running = value
      bars.push({ name, kind: 'start', change: value, start: 0, end: value })
      continue
    }
    const start = running
    running += value
    bars.push({
      name,
      kind: value < 0 ? 'decrease' : 'increase',
      change: value,
      start,
      end: running
    })
  }
  const last = bars[bars.length - 1]
  if (appendTotal && last && last.kind !== 'total') {
    bars.push({ name: totalName || '期末', kind: 'total', change: running, start: 0, end: running })
  }
  return bars
}

export const EMPTY_VALUE = '-' // ECharts 堆叠柱的空位

/**
 * 柱子 → 三个堆叠系列：透明垫底 assist、正半段 positive、负半段 negative。
 * ECharts 默认按同号堆叠（stackStrategy samesign），正负各自从 0 往外叠：
 * 整根在 0 以上时垫底到较低端；整根在 0 以下时垫底到较高端（负数）；跨过 0 时不垫底，正、负两段各画一截
 */
export function toWaterfallSeries(bars: WaterfallBar[]) {
  const assist: (number | string)[] = []
  const positive: (number | string)[] = []
  const negative: (number | string)[] = []
  for (const bar of bars) {
    const low = Math.min(bar.start, bar.end)
    const high = Math.max(bar.start, bar.end)
    if (low >= 0) {
      assist.push(low)
      positive.push(high - low)
      negative.push(EMPTY_VALUE)
    } else if (high <= 0) {
      assist.push(high)
      positive.push(EMPTY_VALUE)
      negative.push(low - high)
    } else {
      assist.push(EMPTY_VALUE)
      positive.push(high)
      negative.push(low)
    }
  }
  return {
    categories: bars.map((bar) => bar.name),
    assist,
    positive,
    negative
  }
}

// ========== 关系图 ==========

/** 关系图的一行：源节点、目标节点（可空）、权重（可空）、源节点分类（可空） */
export interface GraphRow {
  source?: unknown
  target?: unknown
  value?: unknown
  category?: unknown
}

export interface GraphNode {
  name: string
  degree: number // 连线数（度）
  category?: number // 分类序号，对应 categories；没有分类时为 undefined
}

export interface GraphLink {
  source: string
  target: string
  value?: number
}

/**
 * 关系图的节点和边
 *
 * 1. 源节点为空的行忽略；目标为空的行只登记源节点（孤立节点）；
 * 2. 自环（源、目标相同）不画线，只登记节点；
 * 3. 同一源、目标的多行合并为一条边，权重为数字时相加；
 * 4. 分类取该节点作为源节点时第一次出现的非空分类；节点按第一次出现的顺序。
 */
export function buildGraphData(rows: GraphRow[] | null | undefined) {
  const nodes = new Map<string, GraphNode>()
  const categoryNames: string[] = []
  const addNode = (name: string) => {
    let node = nodes.get(name)
    if (!node) {
      node = { name, degree: 0 }
      nodes.set(name, node)
    }
    return node
  }
  const links = new Map<string, GraphLink>()
  for (const row of rows || []) {
    const source = toName(row?.source)
    if (!source) {
      continue
    }
    const sourceNode = addNode(source)
    const category = toName(row?.category)
    if (category && sourceNode.category === undefined) {
      let index = categoryNames.indexOf(category)
      if (index < 0) {
        index = categoryNames.push(category) - 1
      }
      sourceNode.category = index
    }
    const target = toName(row?.target)
    if (!target || target === source) {
      continue
    }
    addNode(target)
    const value = toFinite(row?.value)
    const key = JSON.stringify([source, target])
    const link = links.get(key)
    if (link) {
      if (value !== null) {
        link.value = (link.value || 0) + value
      }
      continue
    }
    links.set(key, value === null ? { source, target } : { source, target, value })
    sourceNode.degree++
    nodes.get(target)!.degree++
  }
  return {
    nodes: [...nodes.values()],
    links: [...links.values()],
    categories: categoryNames.map((name) => ({ name }))
  }
}

// ========== 箱线图 ==========

/** 箱线图的一行：分类，加原始样本 value，或已算好的五个统计量 */
export interface BoxplotRow {
  name?: unknown
  value?: unknown
  min?: unknown
  q1?: unknown
  median?: unknown
  q3?: unknown
  max?: unknown
}

const BOX_KEYS = ['min', 'q1', 'median', 'q3', 'max'] as const

/** 线性插值分位数（同 Excel QUARTILE.INC）；sorted 已升序且非空 */
const quantile = (sorted: number[], p: number) => {
  const pos = (sorted.length - 1) * p
  const lower = Math.floor(pos)
  const upper = Math.ceil(pos)
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (pos - lower)
}

/** 保留到 10 位小数，避免浮点尾差出现在提示里 */
const round = (value: number) => Number(value.toFixed(10))

/**
 * 箱线图
 *
 * 每个分类按第一次出现的顺序排列（名称为空的行忽略），取值二选一：
 * 1. 五值行：min、q1、median、q3、max 五个用途都映射了且都是数字、且从小到大有序时，直接作为该分类的箱体（同分类取第一行）；
 *    五个里只填了一部分、有非数字或顺序不对的行按不合法跳过，计入 invalid，不猜缺的统计量；
 * 2. 样本行：只有 value 时作为该分类的一个样本，按四分位（线性插值）算箱体，须线超出 1.5 倍四分位距的样本作为离群点；
 * 一个分类既有五值行又有样本行时以五值行为准。没有任何有效值的分类保留位置、箱体为空。
 */
export function buildBoxplotData(rows: BoxplotRow[] | null | undefined) {
  const categories: string[] = []
  const given = new Map<string, number[]>()
  const samples = new Map<string, number[]>()
  let invalid = 0
  for (const row of rows || []) {
    const name = toName(row?.name)
    if (!name) {
      continue
    }
    if (!categories.includes(name)) {
      categories.push(name)
    }
    const present = BOX_KEYS.filter(
      (key) => row?.[key] !== undefined && row?.[key] !== null && row?.[key] !== ''
    )
    if (present.length > 0) {
      const values = BOX_KEYS.map((key) => toFinite(row?.[key]))
      const ordered =
        values.every((value) => value !== null) &&
        values.every((value, index) => index === 0 || values[index - 1]! <= value!)
      if (!ordered) {
        invalid++
        continue
      }
      if (!given.has(name)) {
        given.set(name, values as number[])
      }
      continue
    }
    const value = toFinite(row?.value)
    if (value === null) {
      invalid++
      continue
    }
    samples.set(name, [...(samples.get(name) || []), value])
  }
  const outliers: [number, number][] = []
  const boxes = categories.map((name, index) => {
    const box = given.get(name)
    if (box) {
      return box
    }
    const list = (samples.get(name) || []).slice().sort((a, b) => a - b)
    if (!list.length) {
      return EMPTY_VALUE
    }
    const q1 = quantile(list, 0.25)
    const median = quantile(list, 0.5)
    const q3 = quantile(list, 0.75)
    const iqr = q3 - q1
    const lowFence = q1 - 1.5 * iqr
    const highFence = q3 + 1.5 * iqr
    const inside = list.filter((value) => value >= lowFence && value <= highFence)
    list
      .filter((value) => value < lowFence || value > highFence)
      .forEach((value) => outliers.push([index, value]))
    return [inside[0], q1, median, q3, inside[inside.length - 1]].map(round)
  })
  return {
    categories,
    boxes,
    outliers,
    invalid
  }
}

// ========== K 线图 ==========

/** K 线的一行：日期（分类）、开盘、收盘、最低、最高 */
export interface CandlestickRow {
  name?: unknown
  open?: unknown
  close?: unknown
  low?: unknown
  high?: unknown
}

/**
 * K 线图：按行的顺序排列（名称为空的行忽略），ECharts 的数据顺序为 [开盘, 收盘, 最低, 最高]，与数据集的列顺序无关。
 * 四个值有缺、非数字，或最低高于开收盘、最高低于开收盘的行保留日期位置、K 线为空，计入 invalid
 */
export function buildCandlestickData(rows: CandlestickRow[] | null | undefined) {
  const categories: string[] = []
  const values: (number[] | string)[] = []
  let invalid = 0
  for (const row of rows || []) {
    const name = toName(row?.name)
    if (!name) {
      continue
    }
    categories.push(name)
    const open = toFinite(row?.open)
    const close = toFinite(row?.close)
    const low = toFinite(row?.low)
    const high = toFinite(row?.high)
    if (
      open === null ||
      close === null ||
      low === null ||
      high === null ||
      low > Math.min(open, close) ||
      high < Math.max(open, close)
    ) {
      values.push(EMPTY_VALUE)
      invalid++
      continue
    }
    values.push([open, close, low, high])
  }
  return {
    categories,
    values,
    invalid
  }
}

// ========== 日期（日历热力图、主题河流共用） ==========

const pad2 = (value: number) => String(value).padStart(2, '0')

/** 是否真实存在的日期（含闰年 2 月 29 日） */
const isRealDate = (year: number, month: number, day: number) => {
  if (month < 1 || month > 12 || day < 1) {
    return false
  }
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  return day <= (month === 2 && leap ? 29 : days[month - 1])
}

/**
 * 日期 → YYYY-MM-DD；无法识别或不存在的日期（如 2023-02-29、2024-13-01）为 null。
 * 文字按字面取年月日，不经时区换算：YYYY-MM-DD、YYYY/MM/DD、YYYY.MM.DD、YYYYMMDD，后面可带时间；
 * 数字：8 位按 YYYYMMDD，其余按毫秒时间戳取本地日期
 */
export function toDateKey(value: unknown): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : `${value.getFullYear()}-${pad2(value.getMonth() + 1)}-${pad2(value.getDate())}`
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return null
    }
    if (/^\d{8}$/.test(String(value))) {
      return toDateKey(String(value))
    }
    return toDateKey(new Date(value))
  }
  const text = toName(value)
  const match =
    /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/.exec(text) ||
    /^(\d{4})(\d{2})(\d{2})$/.exec(text)
  if (!match) {
    return null
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return isRealDate(year, month, day) ? `${year}-${pad2(month)}-${pad2(day)}` : null
}

// ========== 日历热力图 ==========

/** 日历热力图的一行：日期、数值 */
export interface CalendarHeatmapRow {
  date?: unknown
  value?: unknown
}

/**
 * 日历热力图
 *
 * 1. 日期无法识别或不存在、数值不是数字的行忽略，计入 invalid；没有数据的日子不补 0，按「无观测」显示底色；
 * 2. 同一天的多行相加；按日期升序；
 * 3. 范围：数据都在同一年时为该年全年（含闰日），跨年时为最早到最晚日期；没有数据时为 null，由组件决定；
 * 4. min、max 为数据里的最小、最大值，供色阶自动范围。
 */
export function buildCalendarHeatmapData(rows: CalendarHeatmapRow[] | null | undefined) {
  const days = new Map<string, number>()
  let invalid = 0
  for (const row of rows || []) {
    const date = toDateKey(row?.date)
    const value = toFinite(row?.value)
    if (!date || value === null) {
      invalid++
      continue
    }
    days.set(date, (days.get(date) || 0) + value)
  }
  const data = [...days.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))
  const values = data.map((item) => item[1])
  let range: string | [string, string] | null = null
  if (data.length) {
    const first = data[0][0]
    const last = data[data.length - 1][0]
    range = first.slice(0, 4) === last.slice(0, 4) ? first.slice(0, 4) : [first, last]
  }
  return {
    data,
    range,
    min: values.length ? Math.min(...values) : 0,
    max: values.length ? Math.max(...values) : 0,
    invalid
  }
}

// ========== 平行坐标 ==========

/** 平行坐标的一行：name 为折线名称，其余键各是一根坐标轴 */
export type ParallelRow = Record<string, unknown>

export interface ParallelAxis {
  name: string
  type: 'value' | 'category' // 有非数字的值时为分类轴
  data?: string[] // 分类轴的取值，按第一次出现的顺序
}

/** 动态数据的一根坐标轴：key 为行里的键（原字段名），name 为轴名（显示名） */
export interface ParallelAxisField {
  key: string
  name: string
}

/**
 * 平行坐标
 *
 * 1. 坐标轴：行数组带 axisFields（动态数据，见 chartData.ts 的 parallelRowsFn）时按它的顺序和轴名；
 *    否则（静态数据）为各行除 name 外的键，按第一次出现的顺序；
 * 2. 一根轴上有非空、非数字的值时按分类轴，取值转成文字；否则按数值轴；
 * 3. 缺的值为 null（该折线在这根轴上断开），不补 0；
 * 4. 折线名称取 name，为空时为「第 n 行」。
 */
export function buildParallelData(
  rows: (ParallelRow[] & { axisFields?: ParallelAxisField[] }) | null | undefined
) {
  const list = (rows || []).filter((row) => row && typeof row === 'object')
  let fields: ParallelAxisField[]
  if (Array.isArray(rows?.axisFields)) {
    fields = rows.axisFields
  } else {
    fields = []
    for (const row of list) {
      for (const key of Object.keys(row)) {
        if (key !== 'name' && !fields.some((field) => field.key === key)) {
          fields.push({ key, name: key })
        }
      }
    }
  }
  const isEmpty = (value: unknown) => value === undefined || value === null || value === ''
  const axes: ParallelAxis[] = fields.map(({ key, name }) => {
    const values = list.map((row) => row[key]).filter((value) => !isEmpty(value))
    const category = values.some((value) => toFinite(value) === null)
    if (!category) {
      return {
        name,
        type: 'value'
      }
    }
    return {
      name,
      type: 'category',
      data: [...new Set(values.map((value) => toName(value)))]
    }
  })
  const series = list.map((row, index) => ({
    name: toName(row.name) || `第 ${index + 1} 行`,
    values: axes.map((axis, i) => {
      const value = row[fields[i].key]
      if (isEmpty(value)) {
        return null
      }
      return axis.type === 'value' ? toFinite(value) : toName(value)
    })
  }))
  return {
    axes,
    series
  }
}

// ========== 主题河流 ==========

/** 主题河流的一行：日期、数值、主题 */
export interface ThemeRiverRow {
  date?: unknown
  value?: unknown
  name?: unknown
}

/**
 * 主题河流
 *
 * 1. 日期无法识别、主题为空、数值不是数字或为负的行忽略，计入 invalid；
 * 2. 同一日期、主题的多行相加；
 * 3. ECharts 要求每个主题在每个日期上都有值：某主题缺的日期补 0（河道在该处收窄为 0，不是虚构的观测值）；
 * 4. 日期升序，主题按第一次出现的顺序。
 */
export function buildThemeRiverData(rows: ThemeRiverRow[] | null | undefined) {
  const values = new Map<string, number>()
  const dates = new Set<string>()
  const names: string[] = []
  let invalid = 0
  for (const row of rows || []) {
    const date = toDateKey(row?.date)
    const name = toName(row?.name)
    const value = toFinite(row?.value)
    if (!date || !name || value === null || value < 0) {
      invalid++
      continue
    }
    dates.add(date)
    if (!names.includes(name)) {
      names.push(name)
    }
    const key = JSON.stringify([date, name])
    values.set(key, (values.get(key) || 0) + value)
  }
  const sortedDates = [...dates].sort()
  const data: [string, number, string][] = []
  for (const name of names) {
    for (const date of sortedDates) {
      data.push([date, values.get(JSON.stringify([date, name])) || 0, name])
    }
  }
  return {
    data,
    names,
    dates: sortedDates,
    invalid
  }
}

// ========== 极坐标柱 ==========

/** 极坐标柱的一行：名称、数值 */
export interface PolarBarRow {
  name?: unknown
  value?: unknown
}

/** 极坐标柱：名称为空的行忽略；数值不是数字的保留位置、柱子为空 */
export function buildPolarBarData(rows: PolarBarRow[] | null | undefined) {
  const categories: string[] = []
  const values: (number | string)[] = []
  for (const row of rows || []) {
    const name = toName(row?.name)
    if (!name) {
      continue
    }
    categories.push(name)
    const value = toFinite(row?.value)
    values.push(value === null ? EMPTY_VALUE : value)
  }
  return {
    categories,
    values
  }
}
