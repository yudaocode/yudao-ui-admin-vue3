/**
 * 表格组件（widgetTable）的树形行、树图（widgetTree）的节点：按「节点编号字段」「父节点字段」把平铺的行排成先序展开的树。
 * 规则沿用已评审的可行性样例（table-tree-feasibility.md、front-run/tree/candidate.mjs）：
 * - 两个字段都配置了才开启；键统一转成去首尾空格的字符串比较，6 与 '6' 是同一节点
 * - 父节点为 null、undefined、空串或 0 时为根（0 是芋道表的根约定，如 system_dept.parent_id）
 * - 根和兄弟保持数据集原顺序，不另排序（需要排序由 SQL 控制）
 * - 缺父的行升为根；自指当根；从任何根都到不了的环，取环上按输入顺序的第一个节点断开当根，
 *   挂在环下的节点（不在环上）随子树显示、不升为根；都不丢行、不死循环
 * - 重复编号：首次出现的行拥有这个键，子节点只挂在它下面；后出现的按自己的父节点挂成叶子
 */
import { jsonValueToString } from '@/views/report/ajreport/utils'

/** 树形配置：节点编号字段、父节点字段 */
export interface TableTreeConfig {
  idKey: string
  parentKey: string
}

/** 异常类型：缺编号、重复编号、缺父、环（含自指） */
export type TableTreeIssue = 'empty-id' | 'duplicate-id' | 'missing-parent' | 'cycle'

/** 先序展开后的一行 */
export interface TableTreeRow {
  row: any
  key: string
  depth: number
  rootIndex: number // 所属根的序号（从 0 起），按根分页用
  hasChildren: boolean
  issue?: TableTreeIssue
}

const ROOT_PARENT_VALUES = new Set(['', '0']) // 父节点为这些值时视为根

const toKey = (value: unknown) =>
  value === null || value === undefined ? '' : jsonValueToString(value).trim()

/** 按配置取树形设置：两个字段都填了才开启，否则为 undefined（旧大屏没有这两项，按平铺显示） */
export const getTableTreeConfig = (setup: Record<string, any>): TableTreeConfig | undefined => {
  const idKey = toKey(setup.treeIdKey)
  const parentKey = toKey(setup.treeParentKey)
  return idKey && parentKey ? { idKey, parentKey } : undefined
}

interface TreeNode {
  row: any
  key: string
  parent: string
  children: TreeNode[]
  issue?: TableTreeIssue
}

/**
 * 平铺行 → 先序展开的树形行，并汇总异常
 *
 * @param rows 数据集的行
 * @param config 树形配置
 */
export const buildTreeRows = (
  rows: any[],
  config: TableTreeConfig
): { rows: TableTreeRow[]; issues: TableTreeIssue[] } => {
  const nodes: TreeNode[] = (rows || []).map((row) => ({
    row,
    key: toKey(row?.[config.idKey]),
    parent: toKey(row?.[config.parentKey]),
    children: []
  }))
  const owner = new Map<string, TreeNode>()
  const issues: TableTreeIssue[] = []
  const mark = (node: TreeNode, issue: TableTreeIssue) => {
    node.issue = issue
    issues.push(issue)
  }
  for (const node of nodes) {
    if (!node.key) {
      mark(node, 'empty-id')
    } else if (owner.has(node.key)) {
      mark(node, 'duplicate-id')
    } else {
      owner.set(node.key, node)
    }
  }
  const roots: TreeNode[] = []
  for (const node of nodes) {
    if (ROOT_PARENT_VALUES.has(node.parent)) {
      roots.push(node)
    } else if (node.parent === node.key) {
      mark(node, 'cycle')
      roots.push(node)
    } else if (!owner.has(node.parent)) {
      mark(node, 'missing-parent')
      roots.push(node)
    } else {
      owner.get(node.parent)!.children.push(node)
    }
  }
  const out: TableTreeRow[] = []
  const visited = new Set<TreeNode>()
  // 用栈代替递归：层级很深时不会爆栈
  const walk = (root: TreeNode, rootIndex: number) => {
    const stack: { node: TreeNode; depth: number }[] = [{ node: root, depth: 0 }]
    while (stack.length) {
      const { node, depth } = stack.pop()!
      if (visited.has(node)) {
        continue
      }
      visited.add(node)
      out.push({
        row: node.row,
        key: node.key,
        depth,
        rootIndex,
        // 只算会显示在它下面的子节点：环断开处指回根的那条边不算（否则环尾节点有展开图标、折叠却没有内容）
        hasChildren: node.children.some((child) => !visited.has(child)),
        ...(node.issue ? { issue: node.issue } : {})
      })
      for (let i = node.children.length - 1; i >= 0; i--) {
        stack.push({ node: node.children[i], depth: depth + 1 })
      }
    }
  }
  let rootIndex = 0
  for (const root of roots) walk(root, rootIndex++)
  // 从任何根都到不了的节点：要么在环上，要么挂在环下（如 C→A、A→B、B→A 里的 C）。
  // 沿父节点找到它上方的环，取环上按输入顺序的第一个节点断开当根，环下的节点随它的子树显示，不升为根
  const order = new Map<TreeNode, number>()
  nodes.forEach((node, i) => order.set(node, i))
  for (const node of nodes) {
    if (visited.has(node)) {
      continue
    }
    const breakAt = firstOnCycle(node, owner, order)
    mark(breakAt, 'cycle')
    walk(breakAt, rootIndex++)
  }
  return {
    rows: out,
    issues
  }
}

/**
 * 从任何根都到不了的节点 start 向上找环：沿父节点（编号的首次出现行）走到重复经过的节点即在环上，
 * 返回环上输入顺序最靠前的节点。到不了根的节点父节点一定存在（缺父、根已在前面处理），这里不会走出数据
 */
const firstOnCycle = (
  start: TreeNode,
  owner: Map<string, TreeNode>,
  order: Map<TreeNode, number>
) => {
  const seen = new Set<TreeNode>()
  let node = start
  while (!seen.has(node)) {
    seen.add(node)
    const parent = owner.get(node.parent)
    if (!parent) {
      return start // 防御：数据不符合上面的前提时同原来，从 start 断开
    }
    node = parent
  }
  // node 在环上：绕环一圈取输入顺序最靠前的
  let first = node
  for (let cur = owner.get(node.parent)!; cur !== node; cur = owner.get(cur.parent)!) {
    if (order.get(cur)! < order.get(first)!) {
      first = cur
    }
  }
  return first
}

/** 按折叠状态过滤：折叠节点的子孙不显示，兄弟和后续根照常显示 */
export const visibleTreeRows = (treeRows: TableTreeRow[], collapsedKeys: ReadonlySet<string>) => {
  const result: TableTreeRow[] = []
  let hideBelow = Infinity
  for (const item of treeRows) {
    if (item.depth > hideBelow) {
      continue
    }
    hideBelow = Infinity
    result.push(item)
    if (item.hasChildren && collapsedKeys.has(item.key)) {
      hideBelow = item.depth
    }
  }
  return result
}

/**
 * 先序展开的树形行 → 嵌套节点（树图用）：每行挂到上一层最近出现的节点下，根和兄弟保持原顺序
 *
 * @param treeRows buildTreeRows 的结果
 * @param toNode 一行转成节点（不含 children）
 */
export const nestTreeRows = <T extends { children?: T[] }>(
  treeRows: TableTreeRow[],
  toNode: (item: TableTreeRow) => T
): T[] => {
  const roots: T[] = []
  const path: T[] = [] // 当前行的各级祖先，下标即层级
  for (const item of treeRows) {
    const node = toNode(item)
    path.length = item.depth
    if (item.depth === 0) {
      roots.push(node)
    } else {
      const parent = path[item.depth - 1]
      parent.children = parent.children || []
      parent.children.push(node)
    }
    path.push(node)
  }
  return roots
}

/** 按根分页（静态数据）：一个根连同整棵子树在同一页；total 为根的个数 */
export const pageTreeByRoots = (treeRows: TableTreeRow[], pageNo: number, pageSize: number) => {
  const total = treeRows.reduce((max, item) => Math.max(max, item.rootIndex + 1), 0)
  const from = (pageNo - 1) * pageSize
  return {
    total,
    rows: treeRows.filter((item) => item.rootIndex >= from && item.rootIndex < from + pageSize)
  }
}

/** 异常汇总文字，如「缺父 1 行、环 3 处、重复编号 1 个」；没有异常时为空串 */
export const describeTreeIssues = (issues: TableTreeIssue[]) => {
  const count = (type: TableTreeIssue) => issues.filter((issue) => issue === type).length
  const parts: [number, string][] = [
    [count('missing-parent'), '缺父 {n} 行'],
    [count('cycle'), '环 {n} 处'],
    [count('duplicate-id'), '重复编号 {n} 个'],
    [count('empty-id'), '缺编号 {n} 行']
  ]
  return parts
    .filter(([n]) => n > 0)
    .map(([n, text]) => text.replace('{n}', String(n)))
    .join('、')
}
