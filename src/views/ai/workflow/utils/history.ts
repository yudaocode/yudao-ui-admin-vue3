/**
 * AI 工作流：画布的撤销、重做。以整张图的快照（序列化后的字符串）为单位，图变化后由编辑器调用 record 记录
 */
import { computed } from 'vue'

/** 撤销、重做的配置 */
export interface WorkflowHistoryOptions {
  snapshot: () => string // 取当前图的快照
  restore: (snapshot: string) => void // 把图恢复成快照
  limit?: number // 最多保留的步数，默认 50
}

const RESTORE_SETTLE_MS = 120 // 恢复快照后，等画布重新渲染、量出节点尺寸再取基准快照

/** 画布的撤销、重做 */
export function useWorkflowHistory(options: WorkflowHistoryOptions) {
  const limit = options.limit || 50
  const undoStack = ref<string[]>([]) // 可撤销的快照，不含当前
  const redoStack = ref<string[]>([]) // 可重做的快照
  let current = '' // 当前图的快照，作为下一次记录的基准
  let ready = false // 画布加载完成（调用过 reset）后才开始记录
  let restoring = false // 正在恢复快照：恢复引起的变化不记录

  const canUndo = computed(() => undoStack.value.length > 0)
  const canRedo = computed(() => redoStack.value.length > 0)

  /** 记录一步：图与基准不同时，把基准压入撤销栈，并清空重做栈 */
  function record() {
    if (!ready || restoring) {
      return
    }
    const next = options.snapshot()
    if (next === current) {
      return
    }
    undoStack.value.push(current)
    if (undoStack.value.length > limit) {
      undoStack.value.shift()
    }
    redoStack.value = []
    current = next
  }

  /** 恢复快照；恢复完成后以画布实际的图作为新的基准 */
  function apply(snapshot: string) {
    restoring = true
    current = snapshot
    options.restore(snapshot)
    setTimeout(() => {
      current = options.snapshot()
      restoring = false
    }, RESTORE_SETTLE_MS)
  }

  /** 撤销：先把还没记录的修改记下来，再回到上一步 */
  function undo() {
    record()
    const snapshot = undoStack.value.pop()
    if (snapshot === undefined) {
      return
    }
    redoStack.value.push(current)
    apply(snapshot)
  }

  /** 重做 */
  function redo() {
    const snapshot = redoStack.value.pop()
    if (snapshot === undefined) {
      return
    }
    undoStack.value.push(current)
    apply(snapshot)
  }

  /** 重置：以当前的图作为起点，清空撤销、重做；画布加载完成后调用一次 */
  function reset() {
    undoStack.value = []
    redoStack.value = []
    current = options.snapshot()
    ready = true
  }

  return {
    canUndo,
    canRedo,
    record,
    undo,
    redo,
    reset
  }
}
