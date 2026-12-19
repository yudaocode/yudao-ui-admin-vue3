<!-- 大屏设计器 -->
<!--
 * @Author: Devli
 * @Date: 2021-3-19 10:23:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2023-03-17 17:38:44
-->
<script lang="ts" setup>
import type { HistoryItem, ShortcutAction } from './utils'

import { resetLinkage } from '@/views/report/ajreport/dashboard/components/core/linkage/linkage-state'

import { widgetTools, getToolByCode } from './tools/index'
import Widget from './modules/widget-shell.vue'
import DynamicForm from './modules/setting/dynamic-form.vue'

import RulerTool from '@/views/report/ajreport/dashboard/designer/modules/ruler-tool.vue' // 大屏设计页面的标尺

import ContentMenu from './modules/content-menu.vue'

import { checkPermi } from '@/utils/permission'
import { cloneDeep, isEmpty, isPlainObject } from '@/utils'

import DesignerToolbar from './modules/designer-toolbar.vue'
import DesignerSidebar from './modules/designer-sidebar.vue'
import ShortcutHelp from './modules/shortcut-help.vue'
import { useSelection } from './composables/use-selection'
import { useLayer } from './composables/use-layer'
import { usePersist } from './composables/use-persist'
import { useSnap } from './composables/use-snap'
import { useShortcuts } from './composables/use-shortcuts'
import '../components/styles/iconfont.scss'
import '../components/styles/designer.scss'

// 选中、图层（含编组）与撤销重做、取数与保存、吸附对齐、快捷键分别在 composables 下的 useSelection、useLayer、usePersist、useSnap、useShortcuts；
// 本文件保留布局与缩放、标尺、从工具栏拖入、右侧配置面板
defineOptions({ name: 'AjDashboardDesigner' })

// 进入设计器需要 report:aj:dashboard:design 权限，没有权限显示提示，不取数
const hasDesignPermission = checkPermi(['report:aj:dashboard:design'])

// 网页宽度、中间区的高度（网页高度）：窗口大小或浏览器缩放（50%、125%、175% 等）变化时重新读取，
// 否则中间区、右侧配置栏按打开时的尺寸占位，默认缩放比例也不跟着变
const bodyWidth = ref(document.body.clientWidth)
const middleHeight = ref(document.body.clientHeight)
const widthLeftForTools = 200 // 左侧工具栏宽度
const widthLeftForToolsHideButton = 15 // 左侧工具栏折叠按钮宽度
const widthLeftForOptions = 300 // 右侧属性配置区
const widthPaddingTools = 18
const sizeRange = [20, 40, 60, 80, 100, 150, 200, 300, 400] // 缩放百分比

const toolIsShow = ref(true) // 左侧工具栏是否显示
const grade = ref(false) // 是否显示网格
const layerWidget = ref<any[]>([]) // 图层栏
const bigscreenWidth = ref<number | string>(1920) // 大屏设计的大小
const bigscreenHeight = ref<number | string>(1080)
const dashboard = ref<Record<string, any>>({}) // 大屏属性
const widgets = ref<any[]>([]) // 工作区中拖放的组件
const widgetIndex = ref(0) // 当前激活组件
/**
 * 数据面板所属的组件：按组件 widgetId（缺失时按下标）。选中其他组件时数据面板随之重建，
 * 上一个组件未点「刷新」的修改、进行中的数据集请求不会留到新组件的面板上，保存时也不会写进新组件。
 * 同一组件拖动、缩放、再次点选后不重建、不重新回显（见 showWidgetOptions），面板上的修改保留
 */
const dataPanelOwner = computed(() => {
  const widget = widgets.value[widgetIndex.value]
  return widget ? widget.value.widgetId || 'index-' + widgetIndex.value : ''
})
// 当前激活组件右侧配置属性
const widgetOptions = ref<Record<string, any>>({
  setup: [], // 配置
  data: [], // 数据
  position: [] // 坐标
})
// 大屏根配置项（右侧「大屏设置」）：本设计器自己的一份，打开、导入大屏时由 usePersist 从默认配置深拷贝重建；
// 不直接用 tools 里的 screenConfig，那是模块级共享对象，改写后会带到下一个打开的大屏
const screenOptions = ref<Record<string, any>>(cloneDeep(getToolByCode('screen')!.options))
const activeName = ref('first')
const scaleNum = ref<number | string>(0) // 当前缩放百分比的值
const currentSizeRangeIndex = ref(-1) // 当前是哪个缩放比分比
const widgetParamsConfig = ref<any[]>([]) // 各组件动态数据集的参数配置情况

let timers: ReturnType<typeof setTimeout>[] = [] // 延时任务的定时器，卸载时清理
let screenCode = '' // 大屏的标记：为 screen 时右侧面板编辑的是大屏属性
let dragWidgetCode = '' // 从工具栏拖拽的组件code
let currentWidgetTotal = 0 // 开始拖入时画布上的组件数

const toolbarRef = ref<InstanceType<typeof DesignerToolbar>>() // 顶部工具栏
const rulerToolRef = ref<InstanceType<typeof RulerTool>>() // 标尺
const widgetRefs = ref<InstanceType<typeof Widget>[]>([]) // 画布上的组件实例（modules/widget-shell.vue）
const optionsPanelRef = ref<HTMLElement>() // 右侧配置面板
const workbenchContainerRef = ref<HTMLElement>() // 画布滚动区：空格拖动、⌘/Ctrl + 滚轮缩放
const shortcutHelpVisible = ref(false) // 快捷键帮助
const historyItems = ref<HistoryItem[]>([]) // 操作历史面板的列表

// ========== 布局与缩放 ==========

const middleWidth = computed(() => {
  let widthLeftAndRight = 0
  if (toolIsShow.value) {
    widthLeftAndRight += widthLeftForTools // 左侧工具栏宽度
  }
  widthLeftAndRight += widthLeftForToolsHideButton // 左侧工具栏折叠按钮宽度
  widthLeftAndRight += widthLeftForOptions // 右侧配置栏宽度
  return bodyWidth.value - widthLeftAndRight
}) // 左侧折叠切换时，动态计算中间区的宽度

const bigscreenScaleInWorkbench = computed(() => {
  const widthScale = (middleWidth.value - widthPaddingTools) / +bigscreenWidth.value
  const heightScale = (middleHeight.value - widthPaddingTools) / +bigscreenHeight.value
  return Math.min(widthScale, heightScale)
}) // 设计台按大屏的缩放比例

/**
 * 当前生效的缩放比例：默认档位按设计台自适应，其余按 sizeRange 档位。
 * 画布变换、外层占位、拖动缩放步长、拖入和框选的落点换算共用，避免放大缩小后拖动与鼠标不同步、滚动不到边
 */
const currentScale = computed(() =>
  currentSizeRangeIndex.value === defaultSize.value.index
    ? bigscreenScaleInWorkbench.value
    : sizeRange[currentSizeRangeIndex.value] / 100
)

const step = computed(() => 1 / currentScale.value) // 拖动组件的步长：缩放后鼠标移动 1px 对应的画布像素

const defaultSize = computed(() => {
  const obj: { index: number; size: number | string } = {
    index: -1,
    size: '50'
  }
  sizeRange.some((item, index) => {
    if (item <= 100 * bigscreenScaleInWorkbench.value) {
      obj.index = index
      obj.size = 100 * bigscreenScaleInWorkbench.value
    }
  })
  if (obj.index === -1) {
    obj.index = 0
    obj.size = sizeRange[0]
  }
  return obj
}) // 初始的缩放百分比 和 下标

/**
 * 缩放
 *
 * @param num 0 缩小 1 放大 2 默认比例；档位见 sizeRange
 */
function setSize(num: number) {
  switch (num) {
    case 0:
      if (currentSizeRangeIndex.value !== 0) {
        currentSizeRangeIndex.value -= 1
      }
      break
    case 1:
      if (currentSizeRangeIndex.value !== 8) {
        currentSizeRangeIndex.value += 1
      }
      break
    case 2:
      currentSizeRangeIndex.value = defaultSize.value.index
  }
  scaleNum.value =
    currentSizeRangeIndex.value === defaultSize.value.index
      ? defaultSize.value.size
      : sizeRange[currentSizeRangeIndex.value]
}

/** 初始化 修正插件样式：按大屏尺寸重写标尺刻度 */
function initVueRulerTool() {
  if (!rulerToolRef.value) {
    return
  }
  const vueRulerToolDom = rulerToolRef.value.$el // 操作面板 标尺组件（modules/ruler-tool.vue）
  const contentDom = vueRulerToolDom.querySelector('.vue-ruler-content')
  const vueRulerX = vueRulerToolDom.querySelector('.vue-ruler-h') // 横向标尺
  const vueRulerY = vueRulerToolDom.querySelector('.vue-ruler-v') // 纵向标尺
  contentDom.style.width = '100%'
  contentDom.style.height = '100%'

  let xHtmlContent = ''
  let yHtmlContent = ''
  let currentNum = 0
  while (currentNum < +bigscreenWidth.value) {
    xHtmlContent += `<span class="n" style="left: ${currentNum + 2}px;">${currentNum}</span>`
    currentNum += 50
  }
  currentNum = 0
  while (currentNum < +bigscreenHeight.value) {
    yHtmlContent += `<span class="n" style="top: ${currentNum + 2}px;">${currentNum}</span>`
    currentNum += 50
  }
  vueRulerX.innerHTML = xHtmlContent
  vueRulerY.innerHTML = yHtmlContent
}

/** 屏幕坐标（clientX、clientY）换算成画布坐标：减去画布左上角，再除以当前缩放比例。拖入组件和框选共用 */
function getWorkbenchPoint(clientX: number, clientY: number) {
  const workbench = document.getElementById('workbench')
  const { top, left } = workbench ? workbench.getBoundingClientRect() : { top: 0, left: 0 }
  return { x: (clientX - left) / currentScale.value, y: (clientY - top) / currentScale.value }
}

/** 延时执行，并记录定时器以便卸载时清理 */
function delayRun(fn: () => void, ms: number) {
  const id = setTimeout(() => {
    timers = timers.filter((t) => t !== id)
    fn()
  }, ms)
  timers.push(id)
}

// ========== 选中、图层、取数与保存 ==========

const selection = useSelection({
  widgets,
  widgetRefs,
  grade,
  delayRun,
  getWorkbenchPoint,
  selectWidget: (index) => setOptionsOnClickWidget(index),
  selectScreen: () => setOptionsOnClickScreen(),
  onGroupDragEnd: (values) => handleGroupDragEnd(values)
})
const {
  selectedWidgets,
  groupDragging,
  isGroupDragTarget,
  selectFlag,
  boxSelectFlag,
  widgetsClick,
  widgetsClickAndCtrl,
  handleMouseDown,
  handleCanvasMouseDown,
  handleCanvasMouseMove,
  handleCanvasMouseUp
} = selection

const {
  revoke,
  styleObj,
  visibleContentMenu,
  handleUndo,
  handleRedo,
  jumpHistory,
  hasSelection,
  copySelection,
  deleteSelection,
  setSelectionLocked,
  rightClick,
  handleLayerSort,
  deleteLayer,
  lockLayer,
  unlockLayer,
  copyLayer,
  moveLayerToTop,
  moveLayerToBottom,
  moveLayerUp,
  moveLayerDown,
  alignment,
  groupLayer,
  ungroupLayer
} = useLayer({
  widgets,
  widgetIndex,
  widgetRefs,
  selection,
  layerClick: (event, index) => layerClick(event, index)
})

const { snapEnabled, snapLines, toggleSnap, clearSnapLines, snapWidgetMove, getSnapLineStyle } =
  useSnap({
    widgets,
    selectedWidgets,
    bigscreenWidth,
    bigscreenHeight,
    currentScale
  })

const { getData, saveData, viewScreen, exportDashboard, handleUpload } = usePersist({
  widgets,
  dashboard,
  bigscreenWidth,
  bigscreenHeight,
  toolbarRef,
  screenOptions,
  selectScreen: () => setOptionsOnClickScreen(),
  resetSelectionAfterWidgetsReplaced: selection.resetSelectionAfterWidgetsReplaced,
  resetHistory: () => revoke.reset()
})

// ========== 操作历史与快捷键 ==========

/** 刷新操作历史面板的列表（撤销栈每次记录后、打开面板时） */
function refreshHistory() {
  historyItems.value = revoke.list()
}

/** 操作历史：跳到某一步；换上快照后的记录（widgets 监听）完成后再刷新列表 */
function handleHistoryJump(index: number) {
  jumpHistory(index)
}

/** 取消选中：清掉选中框，右侧面板回到大屏设置 */
function clearSelection() {
  selectedWidgets.value = []
  boxSelectFlag.value = false
  visibleContentMenu.value = false
  selection.handleMouseDown()
  setOptionsOnClickScreen()
}

const message = useMessage()

/** 执行快捷键动作（清单见 utils/shortcuts.ts）；作用于选中的组件，没有选中时复制、删除、锁定不做任何事 */
async function runShortcut(action: ShortcutAction) {
  switch (action) {
    case 'save': {
      // 右侧面板里正在编辑的输入框先失焦，按原有的失焦提交写回组件，再保存
      const active = document.activeElement
      if (active instanceof HTMLElement && active !== document.body) {
        active.blur()
      }
      await nextTick()
      saveData()
      break
    }
    case 'undo':
      handleUndo()
      break
    case 'redo':
      handleRedo()
      break
    case 'duplicate':
      copySelection()
      break
    case 'delete': {
      if (!hasSelection()) {
        return
      }
      try {
        await message.confirm('是否删除所选图层?', '提示')
      } catch {
        return
      }
      if (deleteSelection()) {
        message.success('删除成功!')
      }
      break
    }
    case 'lock':
    case 'unlock': {
      const count = setSelectionLocked(action === 'lock')
      if (count) {
        message.success(`已${action === 'lock' ? '锁定' : '解锁'} ${count} 个组件`)
      }
      break
    }
    case 'selectNone':
      clearSelection()
      break
    case 'help':
      shortcutHelpVisible.value = true
      break
  }
}

const { spaceHeld, panning } = useShortcuts({
  enabled: hasDesignPermission,
  container: workbenchContainerRef,
  run: runShortcut,
  zoom: (direction) => setSize(direction > 0 ? 1 : 0)
})

// ========== 图层栏 ==========

/** 按画布组件生成图层栏 */
function getLayerData(val) {
  const layerWidgetArr: any[] = []
  for (let i = 0; i < val.length; i++) {
    const obj: any = { key: 'item' + i } // 图层拖拽列表的 item-key
    const myItem = getToolByCode(val[i].type)! // 画布上只有已知类型：取数时找不到配置的组件已跳过
    obj.icon = myItem.icon
    obj.code = myItem.code // 组件类型code
    obj.widgetId = val[i].value.widgetId || '' // 唯一id
    obj.groupId = val[i].value.groupId || '' // 编组 id，图层栏按它标出同组
    if (val[i].value.paramsKeys) {
      obj.paramsKeys = val[i].value.paramsKeys
    }
    const options = val[i].options['setup']
    options.forEach((el) => {
      if (el.name == 'layerName') {
        obj.label = el.value
      }
    })
    layerWidgetArr.push(obj)
  }
  layerWidget.value = layerWidgetArr
}

/** 返回每个组件的动态数据集参数配置情况 */
function handlerdynamicDataParamsConfig(val) {
  widgetParamsConfig.value = val.map((item) => item.value.data)
}

/**
 * 按下画布上的组件：先让右侧配置面板里的输入框失焦，再切换选中。
 * 这里阻止了默认行为，输入框不会自己失焦，要等面板换成新组件后才失焦提交，没提交的输入（如图片地址）会落到新组件上；
 * 先失焦则按原有的失焦提交同步写回当前组件。只处理配置面板里的焦点，画布上组件的焦点（方向键微调）不受影响
 */
function handleWidgetMousedown(event: MouseEvent, index: number) {
  const active = document.activeElement
  if (active instanceof HTMLElement && optionsPanelRef.value?.contains(active)) {
    active.blur()
  }
  widgetsClick(event, index)
}

/** 点击图层：选中对应的组件 */
function layerClick(event, index: number) {
  widgetIndex.value = index
  widgetsClick(event, index)
}

// ========== 从工具栏拖入 ==========

/** 开始从工具栏拖入组件 */
function dragStart(widgetCode: string) {
  dragWidgetCode = widgetCode
  currentWidgetTotal = widgets.value.length // 开始拖入时画布上的组件数
}

/** 拖入结束：确实新增了组件时设置编号并选中 */
function dragEnd() {
  // 新增组件后右侧配置要同步更新，否则当前选中的组件没更新会导致配置错乱；
  // 拖到画布之外不会添加组件，所以要先判断是否真的新增了
  nextTick(() => {
    if (widgets.value.length === currentWidgetTotal + 1) {
      // 确实新增了一个组件到操作面板上
      const uuid = Number(Math.random().toString().substr(2)).toString(36)
      widgets.value[currentWidgetTotal].value.widgetId = uuid
      layerWidget.value[currentWidgetTotal].widgetId = uuid
      widgets.value[currentWidgetTotal].value.widgetCode = dragWidgetCode
      const index = widgets.value.length - 1
      widgetIndex.value = index
      widgetsClickAndCtrl(index) // 选中当前新增的组件（不传事件参数，实际不会加入多选集合）
      grade.value = false // 去除网格线
    }
    dragWidgetCode = '' // 本次拖入结束：之后从浏览器外拖进来的内容不会当成上一次的组件
  })
}

/** 画布上的拖动经过：工具栏的组件显示为可放下，其他来源（浏览器外的文件、链接、文字）显示为不可放下 */
function dragOver(evt: DragEvent) {
  evt.preventDefault()
  evt.stopPropagation()
  evt.dataTransfer!.dropEffect = dragWidgetCode ? 'copy' : 'none'
}

/** 拖动一个组件放到工作区中去，在拖动结束时，放到工作区对应的坐标点上去 */
function widgetOnDragged(evt: DragEvent) {
  // 阻止浏览器对放下内容的默认处理：拖入的链接、文件会被打开（如在新标签页打开链接）
  evt.preventDefault()
  const widgetType = dragWidgetCode
  // 只接受从工具栏拖入的组件；浏览器外拖进来的内容（没有工具栏的拖动编码）不处理
  const tool = widgetType ? getToolByCode(widgetType) : undefined
  if (!tool) {
    return
  }

  // 获取结束坐标（屏幕坐标换算成画布坐标）
  const { x, y } = getWorkbenchPoint(evt.clientX, evt.clientY)

  // 复制一个组件
  const widgetJson = {
    type: widgetType,
    value: {
      setup: {},
      data: {},
      position: {
        width: 0,
        height: 0,
        left: 0,
        top: 0,
        zIndex: 0
      }
    },
    options: tool.options
  }
  // 处理默认值
  const widgetJsonValue = getWidgetConfigValue(widgetJson)

  widgetJsonValue.value.position.left = x - widgetJsonValue.value.position.width / 2
  widgetJsonValue.value.position.top = y - widgetJsonValue.value.position.height / 2

  // 将选中的复制组件，放到工作区中去
  widgets.value.push(cloneDeep(widgetJsonValue))
  // 激活新组件的配置属性
  setOptionsOnClickWidget(widgets.value.length - 1)
}

/** 按组件配置项填充默认值 */
function getWidgetConfigValue(widgetJson) {
  setWidgetConfigValue(widgetJson.options.setup, widgetJson.value.setup)
  setWidgetConfigValue(widgetJson.options.position, widgetJson.value.position)
  setWidgetConfigValue(widgetJson.options.data, widgetJson.value.data)
  return widgetJson
}

/** 把配置项的默认值写进组件的值（含折叠分组里的配置项） */
function setWidgetConfigValue(config, configValue) {
  // 循环遍历前非空判断
  if (config) {
    config.forEach((item) => {
      if (isPlainObject(item)) {
        configValue[item.name] = item.value
      }
      if (Array.isArray(item)) {
        item.forEach((itemChild) => {
          itemChild.list.forEach((ev) => {
            configValue[ev.name] = ev.value
          })
        })
      }
    })
  }
}

// ========== 右侧配置面板 ==========

/** 如果是点击大屏设计器中的底层，加载大屏底层属性 */
function setOptionsOnClickScreen() {
  if (selectedWidgets.value.length > 0 && boxSelectFlag.value) {
    // 框选结束后点击大屏底层，保留框选的选中，不切到大屏属性
    return
  }
  selectFlag.value = false
  boxSelectFlag.value = false
  selectedWidgets.value = []
  screenCode = 'screen'
  // 选中不同的组件 右侧都显示第一栏
  activeName.value = 'first'
  widgetOptions.value = screenOptions.value
}

/** 右侧面板当前数据面板所属的组件；显示大屏属性时为空 */
function currentDataPanelOwner() {
  return screenCode == 'screen' ? '' : dataPanelOwner.value
}

/**
 * 右侧面板换成组件 index 的配置项（深拷贝）。数据面板仍属于同一组件时（拖动、缩放、再次点选该组件），
 * 沿用面板当前的数据配置项：数据面板不重新回显，面板上未点「刷新」的修改保留到保存。换组件、从大屏属性切回时整份换新
 *
 * @param index 组件下标（调用前已切到 widgetIndex）
 * @param previousOwner 切换前数据面板所属的组件，见 currentDataPanelOwner
 */
function showWidgetOptions(index: number, previousOwner: string) {
  const options = cloneDeep(widgets.value[index]['options'])
  if (previousOwner && previousOwner === dataPanelOwner.value) {
    options.data = widgetOptions.value.data
  }
  widgetOptions.value = options
}

/** 如果是点击某个组件，获取该组件的配置项；拖动、缩放组件后传入的是新位置 */
function setOptionsOnClickWidget(obj) {
  const previousOwner = currentDataPanelOwner()
  screenCode = ''
  if (typeof obj == 'number') {
    // 先把当前组件下标切到新组件，再换右侧表单的配置项：
    // Element Plus 的开关等控件在挂载时可能补发 change，下标还是旧的话，新组件的默认值会被写到上一个组件上
    widgetIndex.value = obj
    showWidgetOptions(obj, previousOwner)
    return
  }
  if (obj.index < 0 || obj.index >= widgets.value.length) {
    return
  }
  widgetIndex.value = obj.index
  // 只合入新的位置、尺寸：保留锁定标记（disabled）等其余坐标属性，不随拖动、缩放、方向键微调丢掉
  widgets.value[obj.index].value.position = { ...widgets.value[obj.index].value.position, ...obj }
  widgets.value[obj.index].options.position.forEach((el) => {
    for (const key in obj) {
      if (el.name == key) {
        el.value = obj[key]
      }
    }
  })
  showWidgetOptions(obj.index, previousOwner)
}

/** 把组件当前的位置写回它的坐标配置项（options.position），右侧「坐标」面板与之后的改值都以它为准 */
function syncPositionOptions(widget) {
  const position = widget.value.position
  widget.options.position.forEach((el) => {
    if (el.name in position) {
      el.value = position[el.name]
    }
  })
}

/**
 * 整组拖动结束：移动过的组件同步坐标配置，右侧面板换成当前组件同步后的配置，
 * 否则再改宽度等坐标项时，面板里旧的左边距、上边距会把组件写回拖动前的位置。
 * 撤销记录：同步引起的 widgets 监听仍在拖动状态里、不记录；这里在刷新后单独记一条，不与前后的修改合并
 */
function handleGroupDragEnd(values: Record<string, any>[]) {
  widgets.value.forEach((widget) => {
    if (values.includes(widget.value)) {
      syncPositionOptions(widget)
    }
  })
  if (screenCode !== 'screen' && widgets.value[widgetIndex.value]) {
    showWidgetOptions(widgetIndex.value, currentDataPanelOwner())
  }
  nextTick(() => {
    revoke.push(widgets.value, true)
    refreshHistory()
  })
}

/** 将当前选中的组件，右侧属性值更新 */
function widgetValueChanged(key: string, val) {
  if (screenCode == 'screen') {
    const newSetup: any[] = []
    dashboard.value = cloneDeep(val)
    if (bigscreenWidth.value != dashboard.value.width) {
      bigscreenWidth.value = dashboard.value.width
    }
    if (bigscreenHeight.value != dashboard.value.height) {
      bigscreenHeight.value = dashboard.value.height
    }
    widgetOptions.value.setup.forEach((el) => {
      if (el.name == 'width') {
        el.value = bigscreenWidth.value
      } else if (el.name == 'height') {
        el.value = bigscreenHeight.value
      } else if (dashboard.value.hasOwnProperty(el.name)) {
        el['value'] = dashboard.value[el.name]
      }
      newSetup.push(el)
    })
    widgetOptions.value.setup = newSetup
  } else {
    for (let i = 0; i < widgets.value.length; i++) {
      if (widgetIndex.value == i) {
        // 坐标面板只有位置、尺寸：合入原坐标，保留锁定标记（disabled）
        widgets.value[i].value[key] =
          key === 'position'
            ? { ...widgets.value[i].value.position, ...cloneDeep(val) }
            : cloneDeep(val)
        setDefaultValue(widgets.value[i].options[key], val)
      }
    }
  }
}

/** 把右侧表单的值同步回组件的配置项，下次打开面板时回显 */
function setDefaultValue(options, val) {
  for (let i = 0; i < options.length; i++) {
    if (isPlainObject(options[i])) {
      for (const k in val) {
        if (options[i].name == k) {
          options[i].value = val[k]
        }
      }
    } else if (Array.isArray(options[i])) {
      for (let j = 0; j < options[i].length; j++) {
        const list = options[i][j].list
        for (let z = 0; z < list.length; z++) {
          for (const k in val) {
            if (list[z].name == k) {
              list[z].value = val[k]
            }
          }
        }
      }
    }
  }
}

// ========== 监听与生命周期 ==========

watch(
  defaultSize,
  (val) => {
    currentSizeRangeIndex.value = val.index
    scaleNum.value = val.size
  },
  { immediate: true }
)
watch(bigscreenWidth, () => initVueRulerTool())
watch(bigscreenHeight, () => initVueRulerTool())
watch(
  widgets,
  (val) => {
    getLayerData(val)
    handlerdynamicDataParamsConfig(val)
    // 整组拖动中（含松手同步坐标配置的那次刷新）不记录：整次拖动由 handleGroupDragEnd 单独记一条
    if (groupDragging.value) {
      return
    }
    // 记录撤销重做的历史（含可读说明，见 utils/revoke.ts），并刷新操作历史面板
    nextTick(() => {
      revoke.push(widgets.value)
      refreshHistory()
    })
  },
  { deep: true }
)

/** window 上的 mouseup：松开鼠标时去掉网格、吸附参考线 */
function handleWindowMouseup() {
  grade.value = false
  clearSnapLines()
}

/** window 上的 resize（含浏览器缩放）：重新读取网页宽高，中间区和默认缩放比例随之更新 */
function handleWindowResize() {
  bodyWidth.value = document.body.clientWidth
  middleHeight.value = document.body.clientHeight
}

// 没有设计权限时不取数
if (hasDesignPermission) {
  getData()
}

/** 初始化 */
onMounted(() => {
  if (!hasDesignPermission) {
    return
  }
  widgets.value = []
  window.addEventListener('mouseup', handleWindowMouseup)
  window.addEventListener('resize', handleWindowResize)
  nextTick(() => {
    initVueRulerTool() // 初始化 修正插件样式
  })
})

/** 卸载 */
onBeforeUnmount(() => {
  window.removeEventListener('mouseup', handleWindowMouseup)
  window.removeEventListener('resize', handleWindowResize)
  timers.forEach((id) => clearTimeout(id))
  timers = []
  const rect = selection.rect.value
  if (rect && rect.parentNode) {
    rect.parentNode.removeChild(rect)
  }
  selection.rect.value = null
  resetLinkage()
})
</script>

<template>
  <div class="layout aj-dashboard-designer box-border flex w-full h-full overflow-hidden">
    <el-result
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      sub-title="当前账号没有大屏设计权限（report:aj:dashboard:design）"
    />
    <template v-else>
      <DesignerSidebar
        v-if="toolIsShow"
        v-model:layer-widget="layerWidget"
        :width="widthLeftForTools"
        :widget-tools="widgetTools"
        :widget-index="widgetIndex"
        @drag-start="dragStart"
        @drag-end="dragEnd"
        @layer-sort="handleLayerSort"
        @layer-click="layerClick"
      />

      <div
        class="layout-left-fold flex h-full pt-[26%] overflow-hidden text-12px cursor-pointer bg-[#242a30]"
        :style="{ width: widthLeftForToolsHideButton + 'px' }"
        @click="toolIsShow = !toolIsShow"
      >
        <Icon icon="ep:arrow-right" :size="18" />
      </div>

      <div
        class="layout-middle relative box-border items-center h-full text-center align-middle bg-[#242a30] border border-solid border-[#242a30]"
        :style="{ width: middleWidth + 'px', height: middleHeight + 'px' }"
      >
        <DesignerToolbar
          ref="toolbarRef"
          :current-size-range-index="currentSizeRangeIndex"
          :default-size-index="defaultSize.index"
          :scale-num="scaleNum"
          :import-request="handleUpload"
          :snap-enabled="snapEnabled"
          :history-items="historyItems"
          @save="saveData"
          @preview="viewScreen"
          @undo="handleUndo"
          @redo="handleRedo"
          @toggle-snap="toggleSnap"
          @set-size="setSize"
          @export="exportDashboard"
          @history-open="refreshHistory"
          @history-jump="handleHistoryJump"
          @shortcut-help="shortcutHelpVisible = true"
        />
        <!-- 中间操作内容  主体：高度扣掉 40px 工具栏，画布超出时在这里横纵滚动；按住空格时可拖动平移（见 useShortcuts） -->
        <div
          ref="workbenchContainerRef"
          class="workbench-container relative box-border p-0 m-0 h-[calc(100%-40px)] overflow-auto origin-top-left"
          :class="{ 'is-space-pan': spaceHeld || panning, 'is-space-panning': panning }"
          @mousedown="handleMouseDown"
        >
          <!-- 外层按当前生效的缩放比例占位，放大后滚动条能到画布四边 -->
          <div
            :style="{
              width: (+bigscreenWidth + 18) * currentScale + 'px',
              height: (+bigscreenHeight + 18) * currentScale + 'px'
            }"
            class="vue-ruler-tool-wrap"
          >
            <!-- 大屏设计页面的标尺插件 -->
            <RulerTool
              ref="rulerToolRef"
              v-model="dashboard.presetLine"
              class="vueRuler"
              :step-length="50"
              :parent="true"
              :position="'relative'"
              :is-scale-revise="true"
              v-model:visible="dashboard.presetLineVisible"
              :style="{
                width: +bigscreenWidth + 18 + 'px',
                height: +bigscreenHeight + 18 + 'px',
                transform: `scale(${currentScale})`,
                transformOrigin: '0 0'
              }"
            >
              <div
                id="workbench"
                class="relative p-0 m-0 select-none bg-[#1e1e1e] origin-top-left"
                :style="{
                  width: bigscreenWidth + 'px',
                  height: bigscreenHeight + 'px',
                  'background-color': dashboard.backgroundColor,
                  'background-image': 'url(' + dashboard.backgroundImageUrl + ')',
                  'background-position': '0% 0%',
                  'background-size': '100% 100%',
                  'background-repeat': 'initial',
                  'background-attachment': 'initial',
                  'background-origin': 'initial',
                  'background-clip': 'initial'
                }"
                @click.self="setOptionsOnClickScreen"
                @drop="widgetOnDragged($event)"
                @dragover="dragOver($event)"
                @mousedown.self="handleCanvasMouseDown($event)"
                @mouseup="handleCanvasMouseUp($event)"
                @mousemove="handleCanvasMouseMove($event)"
              >
                <div v-if="grade" class="bg-grid"></div>
                <Widget
                  ref="widgetRefs"
                  v-for="(widget, index) in widgets"
                  :key="index"
                  v-model:value="widget.value"
                  :index="index"
                  :step="step"
                  :snap="snapEnabled ? snapWidgetMove : undefined"
                  :external-move="isGroupDragTarget(widget.value)"
                  :type="widget.type"
                  :bigscreen="{ bigscreenWidth, bigscreenHeight }"
                  @on-activated="setOptionsOnClickWidget"
                  @contextmenu.prevent="rightClick($event, index)"
                  @mousedown.prevent="handleWidgetMousedown($event, index)"
                  @mouseup.prevent="grade = false"
                />
                <!-- 吸附对齐的参考线：画布坐标，盖在组件（激活时 z-index 9999）之上，不挡鼠标 -->
                <div
                  v-for="line in snapLines"
                  :key="line.axis"
                  class="pointer-events-none absolute z-10000 bg-[#f56c6c]"
                  :style="getSnapLineStyle(line)"
                ></div>
              </div>
            </RulerTool>
          </div>
        </div>
      </div>

      <div
        ref="optionsPanelRef"
        class="inline-block h-full"
        :style="{ width: widthLeftForOptions + 'px' }"
      >
        <el-tabs v-model="activeName" type="border-card" :stretch="true">
          <el-tab-pane
            v-if="!isEmpty(widgetOptions.setup) || !isEmpty(widgetOptions.collapse)"
            name="first"
            label="配置"
          >
            <DynamicForm
              :options="widgetOptions.setup"
              :layer-widget="layerWidget"
              :widget-index="widgetIndex"
              :widget-params-config="widgetParamsConfig"
              @on-changed="(val) => widgetValueChanged('setup', val)"
            />
          </el-tab-pane>
          <el-tab-pane v-if="!isEmpty(widgetOptions.data)" name="second" label="数据">
            <!-- 数据面板按组件重建（见 dataPanelOwner）：面板上未点「刷新」的修改只属于这个组件 -->
            <DynamicForm
              :key="dataPanelOwner"
              :options="widgetOptions.data"
              @on-changed="(val) => widgetValueChanged('data', val)"
            />
          </el-tab-pane>
          <el-tab-pane v-if="!isEmpty(widgetOptions.position)" name="third" label="坐标">
            <DynamicForm
              :options="widgetOptions.position"
              @on-changed="(val) => widgetValueChanged('position', val)"
            />
          </el-tab-pane>
        </el-tabs>
      </div>

      <ContentMenu
        v-model:visible="visibleContentMenu"
        :style-obj="styleObj"
        @delete-layer="deleteLayer"
        @lock-layer="lockLayer"
        @unlock-layer="unlockLayer"
        @copy-layer="copyLayer"
        @move-layer-to-top="moveLayerToTop"
        @move-layer-to-bottom="moveLayerToBottom"
        @move-layer-up="moveLayerUp"
        @move-layer-down="moveLayerDown"
        @alignment="alignment"
        @group-layer="groupLayer"
        @ungroup-layer="ungroupLayer"
      />
      <ShortcutHelp v-model="shortcutHelpVisible" />
    </template>
  </div>
</template>
