import type { Ref } from 'vue'
import type { ShortcutAction } from '../utils'

import { onBeforeUnmount, onMounted, ref } from 'vue'

import { hasOpenOverlay, isMacPlatform, isTextEditingTarget, matchShortcut } from '../utils'

/**
 * 设计器的键盘快捷键、空格拖动画布、⌘/Ctrl + 滚轮缩放画布。按键清单与作用域见 utils/shortcuts.ts。
 *
 * - 文本输入、输入法组字、打开弹窗时不响应（保存除外，见 shortcuts.ts）；
 * - 按住鼠标（拖动、缩放组件或框选进行中）时不执行改动画布的动作，松开后照常：不会在拖动中途撤销、删除，打乱拖动的结果；
 * - 空格拖动画布：按住空格时在画布区按下左键只平移画布（在捕获阶段拦下，组件不会被选中或拖动），松开空格恢复；
 *   焦点在文本输入里时空格照常输入；
 * - 监听挂在 window 上，卸载时移除
 */
export const useShortcuts = (ctx: {
  enabled: boolean // 有设计权限时才绑定
  container: Ref<HTMLElement | undefined> // 画布滚动区（.workbench-container）
  run: (action: ShortcutAction) => void // 快捷键动作
  zoom: (direction: 1 | -1) => void // 缩放画布一档：1 放大、-1 缩小
}) => {
  const mac = isMacPlatform()
  const spaceHeld = ref(false) // 按住空格：画布区显示抓手，按下左键平移
  const panning = ref(false) // 正在空格拖动画布
  let pointerDown = false // 鼠标按着（拖动、缩放组件或框选中）
  let lastZoom = 0 // 滚轮缩放节流

  /** 改动画布的动作：按住鼠标时不执行 */
  const EDIT_ACTIONS = new Set<ShortcutAction>([
    'undo',
    'redo',
    'duplicate',
    'delete',
    'lock',
    'unlock'
  ])

  /**
   * 焦点是否在画布上（页面主体、画布区内、或选中组件后的隐藏输入框）：空格只在这时用于拖动画布，
   * 焦点在工具栏按钮、面板控件上时空格保留原来的点击、切换作用
   */
  const isCanvasFocus = (target: EventTarget | null) =>
    !(target instanceof HTMLElement) ||
    target === document.body ||
    target === document.documentElement ||
    target.classList.contains('avue-draggable-focus') ||
    !!ctx.container.value?.contains(target)

  const onKeydown = (event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229) {
      return // 输入法组字中
    }
    const inText = isTextEditingTarget(event.target)
    if (event.code === 'Space' || event.key === ' ') {
      if (inText || !isCanvasFocus(event.target) || hasOpenOverlay()) {
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return
      }
      event.preventDefault() // 不滚动页面、不触发按钮
      spaceHeld.value = true
      return
    }
    const shortcut = matchShortcut(event, mac)
    if (!shortcut) {
      return
    }
    if (inText && !shortcut.allowInText) {
      return
    }
    if (hasOpenOverlay()) {
      return
    }
    if (pointerDown && EDIT_ACTIONS.has(shortcut.action)) {
      event.preventDefault()
      return
    }
    event.preventDefault()
    event.stopPropagation()
    if (event.repeat && shortcut.action !== 'undo' && shortcut.action !== 'redo') {
      return
    }
    ctx.run(shortcut.action)
  }

  const onKeyup = (event: KeyboardEvent) => {
    if (event.code === 'Space' || event.key === ' ') {
      spaceHeld.value = false
    }
  }

  const onPointerDown = () => {
    pointerDown = true
  }
  const onPointerUp = () => {
    pointerDown = false
  }
  /** 切走窗口时松开的按键、鼠标收不到：一律复位 */
  const onWindowBlur = () => {
    pointerDown = false
    spaceHeld.value = false
  }

  /** 画布区按下（捕获阶段）：按住空格时改为平移画布，组件、框选都收不到这次按下 */
  const onContainerMousedown = (event: MouseEvent) => {
    const container = ctx.container.value
    if (!spaceHeld.value || event.button !== 0 || !container) {
      return
    }
    event.preventDefault()
    event.stopImmediatePropagation()
    panning.value = true
    const startX = event.clientX
    const startY = event.clientY
    const startLeft = container.scrollLeft
    const startTop = container.scrollTop
    const onMove = (ev: MouseEvent) => {
      if ((ev.buttons & 1) === 0) {
        onUp()
        return
      }
      container.scrollLeft = startLeft - (ev.clientX - startX)
      container.scrollTop = startTop - (ev.clientY - startY)
    }
    const onUp = () => {
      panning.value = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  /** ⌘/Ctrl + 滚轮（含触控板双指缩放）：按档位缩放画布，不缩放整个网页 */
  const onWheel = (event: WheelEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.deltaY === 0) {
      return
    }
    event.preventDefault()
    const now = Date.now()
    if (now - lastZoom < 150) {
      return
    }
    lastZoom = now
    ctx.zoom(event.deltaY < 0 ? 1 : -1)
  }

  let boundContainer: HTMLElement | undefined
  onMounted(() => {
    if (!ctx.enabled) {
      return
    }
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('keyup', onKeyup)
    window.addEventListener('mousedown', onPointerDown, true)
    window.addEventListener('mouseup', onPointerUp, true)
    window.addEventListener('blur', onWindowBlur)
    boundContainer = ctx.container.value
    boundContainer?.addEventListener('mousedown', onContainerMousedown, true)
    boundContainer?.addEventListener('wheel', onWheel, { passive: false })
  })
  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('keyup', onKeyup)
    window.removeEventListener('mousedown', onPointerDown, true)
    window.removeEventListener('mouseup', onPointerUp, true)
    window.removeEventListener('blur', onWindowBlur)
    boundContainer?.removeEventListener('mousedown', onContainerMousedown, true)
    boundContainer?.removeEventListener('wheel', onWheel)
    boundContainer = undefined
  })

  return { mac, spaceHeld, panning }
}
