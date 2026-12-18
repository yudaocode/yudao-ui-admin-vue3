/**
 * 大屏设计器的快捷键清单：按键绑定（useShortcuts.ts）和「快捷键」帮助（shortcut-help.vue）共用这一份，
 * 帮助里显示的按键就是实际绑定的按键，按平台显示 ⌘ 或 Ctrl。
 *
 * 作用域：只在设计器页面、焦点不在文本输入（输入框、文本域、下拉框、可编辑区域）里、没有打开弹窗时响应；
 * 输入法组字中（isComposing）一律不响应。画布上选中组件后获得焦点的隐藏输入框（.avue-draggable-focus，方向键微调用）算画布，不算文本输入。
 * 保存（⌘/Ctrl + S）在文本输入里也响应：先让输入框失焦提交，再保存。
 */

/** 可绑定的动作 */
export type ShortcutAction =
  'save' | 'undo' | 'redo' | 'duplicate' | 'delete' | 'lock' | 'unlock' | 'selectNone' | 'help'

/** 帮助里的一行 */
export interface ShortcutHelpItem {
  label: string
  keys: string
  note?: string // 补充说明：作用对象、前提
}

interface ShortcutDef {
  action: ShortcutAction
  label: string
  note?: string
  keys: (mac: boolean) => string // 帮助里显示的按键
  match: (event: KeyboardEvent, mac: boolean) => boolean
  allowInText?: boolean // 在文本输入里也响应
}

/** 是否 macOS：⌘ 作修饰键 */
export const isMacPlatform = () => {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
  const platform = nav.userAgentData?.platform || nav.platform || nav.userAgent || ''
  return /mac|iphone|ipad|ipod/i.test(platform)
}

/** 修饰键：macOS 为 ⌘（且不按 Ctrl），其他平台为 Ctrl（且不按 ⌘）；Alt 都不能按 */
const mod = (event: KeyboardEvent, mac: boolean) =>
  !event.altKey && (mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)

/** 不带任何修饰键（Shift 除外由调用方判断） */
const plain = (event: KeyboardEvent) => !event.ctrlKey && !event.metaKey && !event.altKey

const key = (event: KeyboardEvent) => (event.key || '').toLowerCase()

const modName = (mac: boolean) => (mac ? '⌘' : 'Ctrl')

const SHORTCUTS: ShortcutDef[] = [
  {
    action: 'save',
    label: '保存大屏',
    keys: (mac) => `${modName(mac)} + S`,
    match: (e, mac) => mod(e, mac) && !e.shiftKey && key(e) === 's',
    allowInText: true
  },
  {
    action: 'undo',
    label: '撤销',
    keys: (mac) => `${modName(mac)} + Z`,
    match: (e, mac) => mod(e, mac) && !e.shiftKey && key(e) === 'z'
  },
  {
    action: 'redo',
    label: '重做',
    keys: (mac) => (mac ? '⌘ + Shift + Z' : 'Ctrl + Shift + Z 或 Ctrl + Y'),
    match: (e, mac) =>
      mod(e, mac) && ((e.shiftKey && key(e) === 'z') || (!mac && !e.shiftKey && key(e) === 'y'))
  },
  {
    action: 'duplicate',
    label: '复制选中组件',
    note: '副本向右下偏移；多选时一起复制',
    keys: (mac) => `${modName(mac)} + D`,
    match: (e, mac) => mod(e, mac) && !e.shiftKey && key(e) === 'd'
  },
  {
    action: 'delete',
    label: '删除选中组件',
    note: '删除前确认，可撤销',
    keys: (mac) => (mac ? '⌫ 或 ⌦' : 'Delete 或 Backspace'),
    match: (e) => plain(e) && !e.shiftKey && (e.key === 'Delete' || e.key === 'Backspace')
  },
  {
    action: 'lock',
    label: '锁定选中组件',
    note: '锁定后不能拖动',
    keys: (mac) => `${modName(mac)} + L`,
    match: (e, mac) => mod(e, mac) && !e.shiftKey && key(e) === 'l'
  },
  {
    action: 'unlock',
    label: '解锁选中组件',
    keys: (mac) => `${modName(mac)} + Shift + L`,
    match: (e, mac) => mod(e, mac) && e.shiftKey && key(e) === 'l'
  },
  {
    action: 'selectNone',
    label: '取消选中',
    note: '右侧面板回到大屏设置',
    keys: () => 'Esc',
    match: (e) => plain(e) && e.key === 'Escape'
  },
  {
    action: 'help',
    label: '快捷键帮助',
    keys: () => '?（Shift + /）',
    match: (e) => plain(e) && e.key === '?'
  }
]

/** 只有说明、没有键盘动作的操作（鼠标配合、原有的按键），只在帮助里列出 */
const OTHER_HELP: ((mac: boolean) => ShortcutHelpItem)[] = [
  () => ({ label: '微调位置', keys: '↑ ↓ ← →', note: '选中单个组件后，每次 1 像素' }),
  (mac) => ({ label: '缩放画布', keys: `${modName(mac)} + 滚轮`, note: '按工具栏的缩放档位' }),
  () => ({ label: '拖动画布', keys: '按住空格 + 拖动鼠标左键', note: '画布超出可视区时平移' }),
  () => ({ label: '多选', keys: 'Ctrl + 点击', note: '或在画布空白处拖出选框' }),
  () => ({ label: '显示 / 隐藏标尺', keys: 'R' })
]

/** 按键 → 动作；没有匹配时为 undefined */
export const matchShortcut = (event: KeyboardEvent, mac: boolean) =>
  SHORTCUTS.find((item) => item.match(event, mac))

/** 帮助列表：键盘快捷键在前，其余操作在后 */
export const getShortcutHelp = (mac: boolean): ShortcutHelpItem[] => [
  ...SHORTCUTS.map((item) => ({ label: item.label, keys: item.keys(mac), note: item.note })),
  ...OTHER_HELP.map((item) => item(mac))
]

/** 不当作文本输入的 input 类型（按键对它们没有编辑含义） */
const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'range',
  'color',
  'file',
  'image'
])

/**
 * 按键目标是否在编辑文本：输入框、文本域、下拉框、可编辑区域。
 * 画布组件的隐藏输入框（.avue-draggable-focus）不算：它只为接收方向键，选中组件后焦点就在它上面
 */
export const isTextEditingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  if (target.classList.contains('avue-draggable-focus')) {
    return false
  }
  if (target.isContentEditable) {
    return true
  }
  const tag = target.tagName
  if (tag === 'TEXTAREA' || tag === 'SELECT') {
    return true
  }
  if (tag === 'INPUT') {
    return !NON_TEXT_INPUT_TYPES.has((target as HTMLInputElement).type)
  }
  return false
}

/** 是否打开着 Element Plus 的弹窗、抽屉、消息确认框（遮罩可见） */
export const hasOpenOverlay = () =>
  Array.from(document.querySelectorAll('.el-overlay')).some(
    (el) => (el as HTMLElement).getClientRects().length > 0
  )
