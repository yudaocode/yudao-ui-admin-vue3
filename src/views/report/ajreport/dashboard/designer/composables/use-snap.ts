import type { Ref } from 'vue'
import type { DraggablePayload } from '../modules/draggable-resizable.vue'

import { ref } from 'vue'

/** 参考线：axis 为 x 时是竖线（画布横坐标 pos），为 y 时是横线（画布纵坐标 pos） */
export interface SnapLine {
  axis: 'x' | 'y'
  pos: number
}

const SNAP_DISTANCE = 6 // 吸附距离（屏幕像素），按当前缩放换算成画布像素

/**
 * 在 targets 里找离 sources 最近、且不超过 threshold 的一对，返回要补的偏移和对齐到的目标线；没有时返回 null
 *
 * @param sources 拖动组件的左（上）边、中线、右（下）边
 * @param targets 画布和其他组件的边、中线
 */
const findSnap = (sources: number[], targets: number[], threshold: number) => {
  let best: { offset: number; target: number } | null = null
  for (const source of sources) {
    for (const target of targets) {
      const offset = target - source
      if (Math.abs(offset) <= threshold && (!best || Math.abs(offset) < Math.abs(best.offset))) {
        best = { offset, target }
      }
    }
  }
  return best
}

/**
 * 设计器的拖动吸附对齐：单个组件拖动时，左右边、中线靠近画布或其他组件的左右边、中线（上下同理）就吸附过去，并显示参考线。
 *
 * 开关默认关闭，只在本次打开设计器时有效：已有大屏照常拖动，不会因为吸附而产生意外的坐标变化。
 * 只作用于鼠标拖动单个组件（DraggableResizable 的拖动）；多选、编组整体拖动、缩放手柄、方向键微调都不吸附。
 * 坐标都是画布坐标（未乘缩放），松手后的位置照常经 blur 写回组件、进入撤销记录
 */
export const useSnap = (ctx: {
  widgets: Ref<any[]> // 画布上的组件
  selectedWidgets: Ref<any[]> // 当前选中的组件实例（多于一个时是整体拖动，不吸附）
  bigscreenWidth: Ref<number | string>
  bigscreenHeight: Ref<number | string>
  currentScale: Ref<number> // 当前生效的缩放比例
}) => {
  const snapEnabled = ref(false) // 吸附开关，默认关闭
  const snapLines = ref<SnapLine[]>([]) // 当前显示的参考线

  /** 去掉参考线：松开鼠标、关闭吸附时调用 */
  const clearSnapLines = () => {
    if (snapLines.value.length > 0) {
      snapLines.value = []
    }
  }

  /** 切换吸附开关 */
  const toggleSnap = () => {
    snapEnabled.value = !snapEnabled.value
    clearSnapLines()
  }

  /** 拖动中的吸附：传给 DraggableResizable 的 snap，rect 为未吸附的位置 */
  const snapWidgetMove = (rect: DraggablePayload) => {
    if (ctx.selectedWidgets.value.length >= 2) {
      // 多选、编组整体拖动：各组件由 useSelection 按同一位移移动，这里不改，避免被点的组件和其他组件错开
      clearSnapLines()
      return {
        left: rect.left,
        top: rect.top
      }
    }
    const width = Number(ctx.bigscreenWidth.value) || 0
    const height = Number(ctx.bigscreenHeight.value) || 0
    const xTargets = [0, width / 2, width]
    const yTargets = [0, height / 2, height]
    ctx.widgets.value.forEach((widget, i) => {
      if (i === Number(rect.index)) {
        return
      }
      const position = widget.value.position
      const left = Number(position.left) || 0
      const top = Number(position.top) || 0
      const w = Number(position.width) || 0
      const h = Number(position.height) || 0
      xTargets.push(left, left + w / 2, left + w)
      yTargets.push(top, top + h / 2, top + h)
    })
    const threshold = SNAP_DISTANCE / ctx.currentScale.value
    const x = findSnap(
      [rect.left, rect.left + rect.width / 2, rect.left + rect.width],
      xTargets,
      threshold
    )
    const y = findSnap(
      [rect.top, rect.top + rect.height / 2, rect.top + rect.height],
      yTargets,
      threshold
    )
    const lines: SnapLine[] = []
    if (x) {
      lines.push({ axis: 'x', pos: x.target })
    }
    if (y) {
      lines.push({ axis: 'y', pos: y.target })
    }
    snapLines.value = lines
    return {
      left: rect.left + (x ? x.offset : 0),
      top: rect.top + (y ? y.offset : 0)
    }
  }

  /** 参考线的样式：贯穿画布，线宽按缩放换算成 1 个屏幕像素 */
  const getSnapLineStyle = (line: SnapLine) => {
    const size = 1 / ctx.currentScale.value + 'px'
    return line.axis === 'x'
      ? { left: line.pos + 'px', top: 0, width: size, height: ctx.bigscreenHeight.value + 'px' }
      : { left: 0, top: line.pos + 'px', width: ctx.bigscreenWidth.value + 'px', height: size }
  }

  return {
    snapEnabled,
    snapLines,
    toggleSnap,
    clearSnapLines,
    snapWidgetMove,
    getSnapLineStyle
  }
}
