/**
 * 桑基图（widget-sankey）、矩形树图（widget-treemap）的数据整形，都是不依赖组件实例的纯函数。
 * 静态数据直接是这里的行；动态数据由 chartData.ts 按字段用途换成同名的行后再整形，两边规则一致。
 */
import { jsonValueToString } from '@/views/report/ajreport/utils'

/** 桑基图的一行：源节点、目标节点、数值 */
export interface SankeyRow {
  source?: unknown
  target?: unknown
  value?: unknown
}

/** 桑基图的一条边 */
export interface SankeyLink {
  source: string
  target: string
  value: number
}

/** 矩形树图的一行：路径（各级名称用分隔符连接）、数值 */
export interface TreemapRow {
  path?: unknown
  value?: unknown
}

/** 矩形树图的一个节点 */
export interface TreemapNode {
  name: string
  value: number
  children?: TreemapNode[]
}

/** 名称：转成字符串并去掉首尾空格；null、undefined 为空串（统计图族 statChartData.ts 同口径复用） */
export const toName = (value: unknown) =>
  value === null || value === undefined ? '' : jsonValueToString(value).trim()

/** 数值：只认数字和数字字符串（含 0、"0"）；空串、布尔、数组、对象等为 NaN（statChartData.ts 同口径复用） */
export const toNumber = (value: unknown) => {
  if (typeof value === 'number') {
    return value
  }
  if (typeof value === 'string' && value.trim()) {
    return Number(value)
  }
  return NaN
}

/**
 * 静态数据（编辑框里可能是 JSON 字符串）或动态数据 → 行数组。
 * 空串、无法解析的文字、解析后不是数组（如 JSON 数字、对象）以及其他非数组值都按没有数据
 */
export const toRowArray = (value: unknown): unknown[] => {
  let rows = value
  if (typeof value === 'string') {
    try {
      rows = JSON.parse(value)
    } catch {
      return []
    }
  }
  return Array.isArray(rows) ? rows : []
}

/** 数值是否可用：有限且不为负 */
const isValidValue = (value: number) => Number.isFinite(value) && value >= 0

/**
 * 桑基图的节点和边
 *
 * 1. 源、目标为空，或数值不是不小于 0 的数字的行忽略；
 * 2. 重复边：同一源、目标的多行数值相加，合成一条边，位置按第一次出现；
 * 3. ECharts 桑基图要求无环：自环、加入后会形成环的边按出现顺序跳过，放进 dropped；
 * 4. 节点按保留的边里第一次出现的顺序。
 *
 * @param rows 静态数据或按字段用途转换后的动态数据
 */
export function buildSankeyData(rows: SankeyRow[] | null | undefined) {
  const merged = new Map<string, SankeyLink>()
  for (const row of rows || []) {
    const source = toName(row?.source)
    const target = toName(row?.target)
    const value = toNumber(row?.value)
    if (!source || !target || !isValidValue(value)) {
      continue
    }
    const key = JSON.stringify([source, target])
    const link = merged.get(key)
    if (link) {
      link.value += value
    } else {
      merged.set(key, { source, target, value })
    }
  }

  const next = new Map<string, string[]>() // 已加入的边：源 → 目标列表
  /** 已加入的边里，from 能否走到 to */
  const reachable = (from: string, to: string) => {
    const stack = [from]
    const visited = new Set<string>()
    while (stack.length) {
      const name = stack.pop()!
      if (name === to) {
        return true
      }
      if (visited.has(name)) {
        continue
      }
      visited.add(name)
      stack.push(...(next.get(name) || []))
    }
    return false
  }
  const links: SankeyLink[] = []
  const dropped: SankeyLink[] = []
  const nodeNames: string[] = []
  const nodeSet = new Set<string>()
  const addNode = (name: string) => {
    if (!nodeSet.has(name)) {
      nodeSet.add(name)
      nodeNames.push(name)
    }
  }
  for (const link of merged.values()) {
    if (link.source === link.target || reachable(link.target, link.source)) {
      dropped.push(link)
      continue
    }
    next.set(link.source, [...(next.get(link.source) || []), link.target])
    links.push(link)
    addNode(link.source)
    addNode(link.target)
  }
  return {
    nodes: nodeNames.map((name) => ({ name })),
    links,
    dropped
  }
}

export const TREEMAP_PATH_SEPARATOR = '/' // 矩形树图路径的默认分隔符

/**
 * 矩形树图的层级数据
 *
 * 1. 路径按分隔符拆成各级名称，去掉首尾空格和空段（如「华东//上海」同「华东/上海」）；没有有效段的行忽略；
 * 2. 数值不是不小于 0 的数字的行忽略；同一路径的多行相加；
 * 3. 每个节点的数值 = 本路径自身的数值 + 全部子节点之和（父路径既有自身数值又有子路径时都计入）；
 * 4. 同级按第一次出现的顺序；显示时的排序由组件的「排序」配置交给 ECharts。
 *
 * @param rows 静态数据或按字段用途转换后的动态数据
 * @param separator 路径分隔符
 */
export function buildTreemapData(
  rows: TreemapRow[] | null | undefined,
  separator = TREEMAP_PATH_SEPARATOR
): TreemapNode[] {
  interface Draft {
    name: string
    own: number
    children: Map<string, Draft>
  }
  const root: Draft = { name: '', own: 0, children: new Map() }
  for (const row of rows || []) {
    const names = toName(row?.path)
      .split(separator)
      .map((name) => name.trim())
      .filter((name) => name)
    const value = toNumber(row?.value)
    if (!names.length || !isValidValue(value)) {
      continue
    }
    let node = root
    for (const name of names) {
      let child = node.children.get(name)
      if (!child) {
        child = { name, own: 0, children: new Map() }
        node.children.set(name, child)
      }
      node = child
    }
    node.own += value
  }
  const toNode = (draft: Draft): TreemapNode => {
    const children = [...draft.children.values()].map(toNode)
    const value = children.reduce((sum, child) => sum + child.value, draft.own)
    return children.length ? { name: draft.name, value, children } : { name: draft.name, value }
  }
  return [...root.children.values()].map(toNode)
}
