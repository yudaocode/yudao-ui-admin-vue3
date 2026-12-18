/**
  撤销重做功能
 * @Author: eyas66
 * @Mail: 33955341@qq.com
 * @Date: 2021-12-13 10:09:23
 * @Last Modified by:   eyas66
 * @Last Modified time: 2021-12-13 10:09:23
 *
 * 每条记录除快照外带一句可读的说明（如「新增 柱状图」「移动 文本框」），由与上一条记录的差异得出，
 * 供设计器的「操作历史」面板列出并跳转（见 list、goTo）；撤销、重做、合并的规则不变
 */

/** 快照里一个组件的摘要：只用于比较两条记录的差异、生成说明 */
interface WidgetSummary {
  id: string
  name: string
  position: string
  size: string
  locked: boolean
  setup: string
  data: string
  groupId: string
}

/** 一条历史记录 */
interface HistoryEntry {
  snapshot: string
  label: string // 可读说明
  time: number // 记录时间（毫秒）
  summary: WidgetSummary[]
}

/** 历史面板的一行 */
export interface HistoryItem {
  index: number // 在全部记录里的位置，传给 goTo
  label: string
  time: number
  state: 'past' | 'current' | 'future' // past 已做（可撤销到）、current 当前、future 已撤销（可重做到）
}

/** 组件的显示名称：图层名称，没有时用组件类型 */
const widgetName = (widget: any) =>
  String(widget?.value?.setup?.layerName || widget?.type || '组件').trim() || '组件'

/** 记录 → 各组件的摘要 */
const summarize = (record: unknown): WidgetSummary[] =>
  (Array.isArray(record) ? record : []).map((widget: any, index) => {
    const value = widget?.value || {}
    const position = value.position || {}
    return {
      id: String(value.widgetId || `#${index}`),
      name: widgetName(widget),
      position: `${position.left},${position.top}`,
      size: `${position.width},${position.height}`,
      locked: !!position.disabled,
      setup: JSON.stringify(value.setup ?? null),
      data: JSON.stringify(value.data ?? null),
      groupId: String(value.groupId || '')
    }
  })

/** 多个组件时只说个数 */
const describe = (verb: string, names: string[]) =>
  names.length === 1 ? `${verb} ${names[0]}` : `${verb} ${names.length} 个组件`

/**
 * 两条记录的差异 → 说明。先看增删，再看图层顺序，最后看各组件改了什么；
 * 同一步里多种修改时按「锁定 / 编组 / 缩放 / 移动 / 配置 / 数据」取最先命中的一种
 */
export const describeChange = (before: WidgetSummary[] | null, after: WidgetSummary[]) => {
  if (!before) {
    return '打开大屏'
  }
  const beforeIds = new Set(before.map((item) => item.id))
  const afterIds = new Set(after.map((item) => item.id))
  const added = after.filter((item) => !beforeIds.has(item.id))
  const removed = before.filter((item) => !afterIds.has(item.id))
  if (added.length && !removed.length) {
    return describe(
      '新增',
      added.map((item) => item.name)
    )
  }
  if (removed.length && !added.length) {
    return describe(
      '删除',
      removed.map((item) => item.name)
    )
  }
  if (added.length && removed.length) {
    return '替换组件'
  }
  const order = (list: WidgetSummary[]) => list.map((item) => item.id).join('|')
  if (order(before) !== order(after)) {
    return '调整图层顺序'
  }
  const beforeMap = new Map(before.map((item) => [item.id, item]))
  const changed = (key: keyof WidgetSummary) =>
    after.filter((item) => beforeMap.get(item.id)![key] !== item[key]).map((item) => item.name)
  const locked = after.filter((item) => beforeMap.get(item.id)!.locked !== item.locked)
  if (locked.length) {
    return describe(
      locked[0].locked ? '锁定' : '解锁',
      locked.map((item) => item.name)
    )
  }
  const grouped = changed('groupId')
  if (grouped.length) {
    return after.some((item) => item.groupId && beforeMap.get(item.id)!.groupId !== item.groupId)
      ? describe('编组', grouped)
      : describe('解除编组', grouped)
  }
  const resized = changed('size')
  if (resized.length) {
    return describe('缩放', resized)
  }
  const moved = changed('position')
  if (moved.length) {
    return describe('移动', moved)
  }
  const setup = changed('setup')
  if (setup.length) {
    return describe('修改配置', setup)
  }
  const data = changed('data')
  if (data.length) {
    return describe('修改数据', data)
  }
  return '更新'
}

export class Revoke {
  // 历史记录
  recordList: HistoryEntry[] = []

  // 撤销记录，用于重做
  redoList: HistoryEntry[] = []

  // 当前记录用currentRecord变量暂时存储，当用户修改时，再存放到recordList
  currentRecord: HistoryEntry | null = null

  // 撤销、重做、跳转后要恢复成当前记录的那一条：设计器换上快照后紧接着的一次 push 认领它，保留原说明和时间
  private restoring: HistoryEntry | null = null

  // 上次插入数据时间
  time = 0

  static readonly MAX = 2000 // 最多保留的记录数（不含当前记录），超过时丢弃最早的

  /** 新记录的说明：与上一条已入栈的记录比较 */
  private entryOf(snapshot: string, record: unknown): HistoryEntry {
    const summary = summarize(record)
    const previous = this.recordList[this.recordList.length - 1]
    return {
      snapshot,
      label: describeChange(previous ? previous.summary : null, summary),
      time: Date.now(),
      summary
    }
  }

  /**
   * 插入历史记录；与上次间隔小于 100ms 时只替换当前记录并返回 false。与当前记录相同的快照不插入。
   * separate 为 true 时（设计器整组拖动松手）作为独立的一步：不与前一次合并，下一次插入也不与它合并。
   * 撤销、重做、跳转之后的第一次修改总是新的一步（新分支）：不与跳转前的修改合并，并清掉旧的可重做记录
   */
  push(record: unknown, separate = false): boolean {
    const nowTime = Date.now()
    const snapshot = JSON.stringify(record)
    // 撤销、重做、跳转换上的快照：认领要恢复的那条记录（说明、时间不变），不算新的修改。
    // 设计器换上快照后若顺带补齐了字段（快照与记录不完全一致），按补齐后的快照认领，仍保留原说明、时间和可重做记录
    if (this.restoring) {
      const restoring = this.restoring
      this.restoring = null
      if (!this.currentRecord) {
        this.currentRecord =
          restoring.snapshot === snapshot
            ? restoring
            : { ...restoring, snapshot, summary: summarize(record) }
        return false
      }
    }
    // 与当前记录相同（如深度监听重复触发）：不是新的修改，不插入，也不清掉可重做记录
    if (this.currentRecord && snapshot === this.currentRecord.snapshot) {
      return false
    }
    // 防止重复添加：间隔小于 100ms 时只替换当前记录（说明按合并后的结果重算）
    if (!separate && this.time + 100 > nowTime) {
      this.currentRecord = this.entryOf(snapshot, record)
      return false
    }

    this.time = separate ? 0 : nowTime

    // 判断之前是否已经存在 currentRecord 记录，有则存储到 recordList
    if (this.currentRecord) {
      this.recordList.push(this.currentRecord)
      // 增加记录后清空重做记录
      this.redoList.splice(0, this.redoList.length)
    }

    this.currentRecord = this.entryOf(snapshot, record)

    // 超过上限时删除最早的
    if (this.recordList.length > Revoke.MAX) {
      this.recordList.shift()
    }

    return true
  }

  /**
   * 清空历史：下一次 push 的记录作为起点（不可再撤销到它之前）。
   * 设计器首次载入大屏时调用，载入前的空画布不进历史，否则它是否成为一条记录取决于载入快慢（100ms 合并）
   */
  reset(): void {
    this.recordList = []
    this.redoList = []
    this.currentRecord = null
    this.restoring = null
    this.time = 0
  }

  /** 全部记录，从旧到新：已做的、当前、已撤销的 */
  private all(): HistoryEntry[] {
    return [
      ...this.recordList,
      ...(this.currentRecord ? [this.currentRecord] : []),
      ...this.redoList.slice().reverse()
    ]
  }

  /** 历史面板的列表，从旧到新 */
  list(): HistoryItem[] {
    const past = this.recordList.length
    const hasCurrent = !!this.currentRecord
    return this.all().map((entry, index) => ({
      index,
      label: entry.label,
      time: entry.time,
      state: index < past ? 'past' : index === past && hasCurrent ? 'current' : 'future'
    }))
  }

  /**
   * 跳到第 index 条记录（list 里的位置），返回它的快照；越界、就是当前记录或当前记录尚未生成时返回 false。
   * 之前的记录可再撤销，之后的记录可再重做；设计器换上快照后的那次 push 恢复它为当前记录
   */
  goTo(index: number): unknown[] | false {
    if (!this.currentRecord) {
      return false
    }
    const all = this.all()
    if (index < 0 || index >= all.length || all[index] === this.currentRecord) {
      return false
    }
    const target = all[index]
    this.recordList = all.slice(0, index)
    this.redoList = all.slice(index + 1).reverse()
    this.currentRecord = null
    this.restoring = target
    // 跳转前 100ms 内的修改不再与之后的修改合并：跳转后的第一次修改从恢复的记录另起一步，清掉旧的可重做记录
    this.time = 0
    return JSON.parse(target.snapshot)
  }

  /** 撤销：返回上一条记录，没有可撤销的记录时返回 false */
  undo(): unknown[] | false {
    // 起点（载入的大屏）在 currentRecord 里，第一次修改后 recordList 才有记录；为空时没有可撤销的记录
    if (this.recordList.length === 0 || !this.currentRecord) {
      return false
    }
    return this.goTo(this.recordList.length - 1)
  }

  /** 重做：返回最近撤销的记录，没有时返回 false */
  redo(): unknown[] | false {
    // 没有重做记录
    if (this.redoList.length === 0 || !this.currentRecord) {
      return false
    }
    return this.goTo(this.recordList.length + 1)
  }

  /** 是否可撤销、可重做（工具栏按钮状态） */
  canUndo(): boolean {
    return this.recordList.length > 0 && !!this.currentRecord
  }

  canRedo(): boolean {
    return this.redoList.length > 0 && !!this.currentRecord
  }
}
