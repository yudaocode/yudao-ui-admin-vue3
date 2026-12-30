/**
 * AI 工作流：自动排版。按连线方向从左到右分层：没有上游的节点在第一列，其它节点排在最靠后的上游节点的下一列；
 * 同一列内按上游节点的位置排序，减少连线交叉。循环体内的节点在循环容器里单独排版，容器按内容调整大小。
 * 只计算位置与容器大小，不修改图
 */
import { AiWorkflowNodeTypeEnum } from '@/utils/constants'

import { WORKFLOW_LOOP_BODY_OFFSET, WORKFLOW_LOOP_DEFAULT_SIZE } from './graph'

/** 参与排版的节点 */
export interface WorkflowLayoutNode {
  id: string // 节点编号
  type?: string // 节点类型
  parentNode?: string // 所在的循环节点编号
  position: { x: number; y: number } // 当前位置
  width: number // 实际宽度
  height: number // 实际高度
}

/** 参与排版的连线 */
export interface WorkflowLayoutEdge {
  source: string // 起点节点编号
  target: string // 终点节点编号
}

/** 排版结果：节点的新位置（循环体内的节点相对循环容器）、循环容器的新大小 */
export interface WorkflowLayoutResult {
  positions: Map<string, { x: number; y: number }> // 节点编号 → 新位置
  sizes: Map<string, { width: number; height: number }> // 循环节点编号 → 容器新大小
}

const COLUMN_GAP = 90 // 列间距
const ROW_GAP = 36 // 同一列内节点的间距
const ORIGIN = { x: 80, y: 320 } // 顶层节点：第一列的横坐标、各列垂直居中的轴线
const LOOP_PADDING = 30 // 循环容器右侧、底部的留白

/** 一组节点（顶层，或同一个循环体内）分层排版，返回各节点的位置与整体的宽高；origin 为左上角 */
function layoutGroup(
  nodes: WorkflowLayoutNode[],
  edges: WorkflowLayoutEdge[],
  origin: { x: number; y: number },
  center: boolean
) {
  const ids = new Set(nodes.map((node) => node.id))
  const incoming = new Map<string, string[]>()
  edges.forEach((edge) => {
    if (edge.source !== edge.target && ids.has(edge.source) && ids.has(edge.target)) {
      incoming.set(edge.target, [...(incoming.get(edge.target) || []), edge.source])
    }
  })

  // 1. 分层：节点所在的列 = 最靠后的上游节点的列 + 1；成环时忽略回边
  const layers = new Map<string, number>()
  const visiting = new Set<string>()
  const layerOf = (id: string): number => {
    if (layers.has(id)) {
      return layers.get(id)!
    }
    if (visiting.has(id)) {
      return -1
    }
    visiting.add(id)
    let layer = 0
    ;(incoming.get(id) || []).forEach((source) => {
      layer = Math.max(layer, layerOf(source) + 1)
    })
    visiting.delete(id)
    layers.set(id, layer)
    return layer
  }
  const columns: WorkflowLayoutNode[][] = []
  nodes.forEach((node) => {
    const layer = layerOf(node.id)
    columns[layer] = [...(columns[layer] || []), node]
  })

  // 2. 列内排序：按上游节点在各自列里的平均位置，相同时保持原来的上下顺序
  const orders = new Map<string, number>()
  for (let index = 0; index < columns.length; index++) {
    const column = columns[index] || []
    const weightOf = (node: WorkflowLayoutNode) => {
      const sources = (incoming.get(node.id) || []).filter((source) => orders.has(source))
      return sources.length > 0
        ? sources.reduce((sum, source) => sum + orders.get(source)!, 0) / sources.length
        : Number.MAX_SAFE_INTEGER
    }
    column.sort((a, b) => weightOf(a) - weightOf(b) || a.position.y - b.position.y)
    column.forEach((node, order) => orders.set(node.id, order))
    columns[index] = column
  }

  // 3. 定位：列从左到右依次排开；列内节点从上到下，顶层各列垂直居中，循环体内顶端对齐
  const positions = new Map<string, { x: number; y: number }>()
  let x = origin.x
  let maxHeight = 0
  columns.forEach((column) => {
    const height =
      column.reduce((sum, node) => sum + node.height, 0) + ROW_GAP * (column.length - 1)
    let y = center ? origin.y - height / 2 : origin.y
    column.forEach((node) => {
      positions.set(node.id, { x: Math.round(x), y: Math.round(y) })
      y += node.height + ROW_GAP
    })
    x += Math.max(...column.map((node) => node.width)) + COLUMN_GAP
    maxHeight = Math.max(maxHeight, height)
  })
  return {
    positions,
    width: x - COLUMN_GAP - origin.x,
    height: maxHeight
  }
}

/** 自动排版：先排各循环体内的节点并得到循环容器的大小，再排顶层节点 */
export function layoutWorkflowGraph(
  nodes: WorkflowLayoutNode[],
  edges: WorkflowLayoutEdge[]
): WorkflowLayoutResult {
  const positions = new Map<string, { x: number; y: number }>()
  const sizes = new Map<string, { width: number; height: number }>()

  // 1. 循环体内的节点：相对循环容器排版，容器不小于默认尺寸
  nodes
    .filter((node) => node.type === AiWorkflowNodeTypeEnum.LOOP)
    .forEach((loop) => {
      const children = nodes.filter((node) => node.parentNode === loop.id)
      const body = layoutGroup(children, edges, WORKFLOW_LOOP_BODY_OFFSET, false)
      body.positions.forEach((position, id) => positions.set(id, position))
      sizes.set(loop.id, {
        width: Math.max(
          WORKFLOW_LOOP_DEFAULT_SIZE.width,
          WORKFLOW_LOOP_BODY_OFFSET.x + body.width + LOOP_PADDING
        ),
        height: Math.max(
          WORKFLOW_LOOP_DEFAULT_SIZE.height,
          WORKFLOW_LOOP_BODY_OFFSET.y + body.height + LOOP_PADDING
        )
      })
    })

  // 2. 顶层节点：循环按排版后的容器大小参与
  const topNodes = nodes
    .filter((node) => !node.parentNode)
    .map((node) => ({ ...node, ...(sizes.get(node.id) || {}) }))
  layoutGroup(topNodes, edges, ORIGIN, true).positions.forEach((position, id) =>
    positions.set(id, position)
  )
  return {
    positions,
    sizes
  }
}
