import type { ShallowRef } from 'vue'

import { useManualRefHistory } from '@vueuse/core'

export const HISTORY_CAPACITY = 50 // 撤销步数上限

const INPUT_DELAY = 500 // 连续输入合并为一步的间隔，毫秒

/**
 * 撤销栈
 *
 * 数据必须按不可变方式修改：快照只保存引用、不做深拷贝，未变化的题目在各步之间共用同一对象
 *
 * @param source 编辑中的数据
 */
export function useDocumentHistory<T extends object>(source: ShallowRef<T>) {
  const history = useManualRefHistory(source, { capacity: HISTORY_CAPACITY, clone: false })
  const pending = ref(false) // 是否有尚未落栈的输入
  let timer: ReturnType<typeof setTimeout> | undefined

  /** 立即落栈；内容没有变化时忽略，避免清空重做栈 */
  function commit() {
    clearTimeout(timer)
    timer = undefined
    pending.value = false
    if (source.value !== history.last.value.snapshot) {
      history.commit()
    }
  }

  /** 延迟落栈，用于连续输入 */
  function commitLater() {
    clearTimeout(timer)
    pending.value = source.value !== history.last.value.snapshot
    timer = setTimeout(commit, INPUT_DELAY)
  }

  /** 撤销；先收尾未落栈的输入，保证能重做回来 */
  function undo() {
    commit()
    history.undo()
  }

  /** 重做 */
  function redo() {
    commit()
    history.redo()
  }

  /** 载入新数据并清空两个栈；先更新基准快照，否则撤销会回到上一份数据 */
  function load(value: T) {
    source.value = value
    commit()
    history.clear()
  }

  /** 停止待执行的落栈 */
  function dispose() {
    clearTimeout(timer)
  }

  return {
    canUndo: computed(() => pending.value || history.canUndo.value),
    canRedo: computed(() => !pending.value && history.canRedo.value),
    undoCount: computed(() => history.undoStack.value.length),
    commit,
    commitLater,
    undo,
    redo,
    load,
    dispose
  }
}
