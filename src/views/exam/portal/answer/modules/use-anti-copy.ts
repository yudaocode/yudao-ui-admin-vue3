import { useEventListener } from '@vueuse/core'

const NOTIFY_INTERVAL_MS = 3000 // 提示间隔：连续触发时，避免刷屏
const EDITABLE_SELECTOR = 'input, textarea, [contenteditable="true"]' // 输入区域

/**
 * 防复制：禁用右键菜单、题干的复制与选中，以及开发者工具、查看源码、保存、打印的快捷键；输入框内可以正常编辑
 *
 * @param isEnabled 是否需要禁用
 * @param notify 提示考生；3 秒内只提示 1 次
 */
export const useAntiCopy = (isEnabled: () => boolean, notify: () => void) => {
  let lastNotifyTime = 0 // 最近一次提示的时间

  /** 是否位于输入区域内；选中文字时，事件目标可能是文本节点 */
  function isEditable(target: EventTarget | null) {
    const el = target instanceof Text ? target.parentElement : target
    return el instanceof Element && !!el.closest(EDITABLE_SELECTOR)
  }

  /** 阻止操作，并提示考生 */
  function preventWithNotify(event: Event) {
    event.preventDefault()
    if (Date.now() - lastNotifyTime < NOTIFY_INTERVAL_MS) {
      return
    }
    lastNotifyTime = Date.now()
    notify()
  }

  /** 右键菜单 */
  function handleContextMenu(event: MouseEvent) {
    if (isEnabled()) {
      preventWithNotify(event)
    }
  }

  /** 复制、剪切 */
  function handleCopy(event: ClipboardEvent) {
    if (isEnabled() && !isEditable(event.target)) {
      preventWithNotify(event)
    }
  }

  /** 选中、拖拽；普通点击也会触发，因此不提示 */
  function handleSelect(event: Event) {
    if (isEnabled() && !isEditable(event.target)) {
      event.preventDefault()
    }
  }

  /** 快捷键 */
  function handleKeydown(event: KeyboardEvent) {
    if (isEnabled() && isForbiddenKey(event)) {
      preventWithNotify(event)
    }
  }

  /** 是否为禁用的快捷键；使用 code 判断，不受大小写与输入法影响 */
  function isForbiddenKey(event: KeyboardEvent) {
    const { code } = event
    if (code === 'F12') {
      return true
    }
    if (!event.ctrlKey && !event.metaKey) {
      return false
    }
    // 开发者工具；macOS 为 Command + Option
    const devtools = event.shiftKey || (event.metaKey && event.altKey)
    if (devtools && ['KeyC', 'KeyI', 'KeyJ'].includes(code)) {
      return true
    }
    // 查看源码、保存、打印
    if (['KeyP', 'KeyS', 'KeyU'].includes(code)) {
      return true
    }
    // 全选、复制、剪切：输入框内放行
    return ['KeyA', 'KeyC', 'KeyX'].includes(code) && !isEditable(event.target)
  }

  // 捕获阶段监听，避免被组件阻止冒泡；组件卸载时自动移除
  useEventListener(document, 'contextmenu', handleContextMenu, true)
  useEventListener(document, ['copy', 'cut'], handleCopy, true)
  useEventListener(document, ['dragstart', 'selectstart'], handleSelect, true)
  useEventListener(document, 'keydown', handleKeydown, true)
}
