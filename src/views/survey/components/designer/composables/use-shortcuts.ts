import type { ShallowRef } from 'vue'

import { useEventListener } from '@vueuse/core'

/** 快捷键操作 */
interface ShortcutActions {
  undo: () => void
  redo: () => void
  save: () => void
  remove: () => void
}

/** 焦点是否在可输入元素内；此时保留浏览器自身的快捷键 */
function isEditing(target: HTMLElement): boolean {
  return target.isContentEditable || !!target.closest('input, textarea, select, .tox')
}

/** 是否打开着弹窗、抽屉或消息确认框；关闭后遮罩仍可能留在页面中，因此只看可见的 */
function hasOpenOverlay(): boolean {
  return Array.from(document.querySelectorAll('.el-overlay, .el-overlay-message-box')).some(
    (element) => element.getClientRects().length > 0
  )
}

/** 设计器快捷键：撤销、重做、保存与删除选中题目 */
export function useShortcuts(
  root: Readonly<ShallowRef<HTMLElement | undefined>>,
  actions: ShortcutActions
) {
  /** 执行操作；设计器用 v-show 隐藏或页面被缓存时不响应 */
  function execute(event: KeyboardEvent, action?: keyof ShortcutActions) {
    if (!action || !root.value?.offsetParent || event.defaultPrevented || event.isComposing) {
      return
    }
    if (hasOpenOverlay()) {
      return
    }
    event.preventDefault()
    // 按住不放时只连续撤销、重做
    if (event.repeat && (action === 'remove' || action === 'save')) {
      return
    }
    actions[action]()
  }

  /** 处理设计器外指定元素的快捷键，如详情页的设计页签；不响应删除，避免误删题目 */
  function handleShortcut(event: KeyboardEvent) {
    const action = getAction(event)
    if (action !== 'remove') {
      execute(event, action)
    }
  }

  useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    const { target } = event
    if (!(target instanceof HTMLElement)) {
      return
    }
    const action = getAction(event)
    // 弹窗挂在 body 下，打开时焦点不在设计器内
    if (target !== document.body && !root.value?.contains(target)) {
      return
    }
    // 输入时只响应保存，撤销与删除保留浏览器自身的行为
    if (isEditing(target) && action !== 'save') {
      return
    }
    execute(event, action)
  })

  return {
    handleShortcut
  }
}

/** 获取按键对应的操作 */
function getAction(event: KeyboardEvent): keyof ShortcutActions | undefined {
  const key = event.key?.toLowerCase() // 浏览器自动填充触发的事件没有 key
  if (event.altKey) {
    return undefined
  }
  if (!event.ctrlKey && !event.metaKey) {
    return key === 'delete' ? 'remove' : undefined
  }
  if (key === 'z') {
    return event.shiftKey ? 'redo' : 'undo'
  }
  return key === 's' && !event.shiftKey ? 'save' : undefined
}
