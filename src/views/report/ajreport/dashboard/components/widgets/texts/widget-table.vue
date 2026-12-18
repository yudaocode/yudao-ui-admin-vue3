<script lang="ts" setup>
import type {
  AjDashboardGetDataReqVO,
  AjDashboardDataRespVO
} from '@/api/report/ajreport/dashboard'
import type { TableTreeIssue, TableTreeRow } from './table-tree'

import { toDisplayString } from 'vue'

import { isEqual } from '@/utils'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import { isAjPageEnabled } from '@/views/report/ajreport/utils'

import RollList from './roll-list.vue'
import { buildXlsxBlob } from './xlsx-writer'
import {
  escapeCsvFormula,
  isHtmlColumn,
  isImageColumn,
  toTableHtmlText,
  vTableHtml
} from './table-html'
import { getTableConditionStyle } from './table-condition'
import TableImageCell from './table-image-cell.vue'
import {
  buildTreeRows,
  describeTreeIssues,
  getTableTreeConfig,
  pageTreeByRoots,
  visibleTreeRows
} from './table-tree'

defineOptions({ name: 'WidgetTable' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsSetup: optionsSetUp,
  optionsData,
  optionsStyle: optionsPosition,
  registerLinkageTarget,
  startRefresh,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData,
  queryEchartsDataPage
} = useWidget(props, { setOptionsData })
const message = useMessage()

const hackReset = ref(true)
// 滚动列表的动画参数（handlerRollFn 按配置改写）；可视行数见 rollVis
const options = reactive<Record<string, any>>({
  titCell: '.hd ul',
  mainCell: '.bd ul',
  effect: 'topLoop',
  autoPage: true,
  autoPlay: true,
  rowHeight: '50px'
})
const header = ref<any[]>([])
const list = ref<any>([]) // 表体显示的行；分页时为当前页

// ========== 分页（setup.pageEnabled） ==========

const DEFAULT_PAGE_SIZE = 10
const pageNo = ref(1) // 已显示的页：动态数据分页时和 list、total 在取数成功后一起更新
const total = ref(0) // 全部行数：静态数据为数组长度，动态数据为后端返回的 total
const staticRows = ref<any[]>([]) // 静态数据分页时的全部行
const pageLoading = ref(false) // 动态数据分页：当前要显示的页正在取数
const pageError = ref('') // 动态数据分页：当前要显示的页取数失败的原因（管理端另有右上角提示，匿名分享只有这里）
/** 动态数据分页要显示的页：取数参数（联动已写入 contextData）、页码、每页行数 */
interface PageRequest {
  params: AjDashboardGetDataReqVO
  pageNo: number
  pageSize: number
}
// 当前要显示的页。翻页、换数据或筛选时换成新的对象，之前发出的请求返回时不是它就丢弃：
// 慢的旧页、旧筛选条件、定时刷新的结果不会覆盖之后要显示的页
let pageRequest: PageRequest | undefined
// 在途的 pageRequest 是不是定时刷新（同一页重取）：滚完翻页时可以直接替换它，翻页、筛选的请求则要等它返回
let pageRefreshing = false
/**
 * 是否分页：配置开启时生效；旧大屏没有该项按关闭，仍是原来一次显示全部、按动画设置滚动。
 * 取值按 isAjPageEnabled 判定，字符串 'false' 等不算开启
 */
const pageEnabled = computed(() => isAjPageEnabled(optionsSetUp.value.pageEnabled))
const pageSize = computed(() => {
  const size = Number(optionsSetUp.value.pageSize)
  return Number.isInteger(size) && size > 0 ? size : DEFAULT_PAGE_SIZE
}) // 每页行数：不是正整数时按 10
// 动态数据分页已显示的每页行数：和页码、行、总数一起在取数成功后更新。改了每页行数、新页还没返回时
// 分页条仍按上次成功的每页行数，避免 Element Plus 按新行数 + 旧总数夹住旧页码再触发换页
const shownPageSize = ref<number>()
const isDynamicPage = computed(
  () => pageEnabled.value && optionsData.value.dataType !== 'staticData'
) // 动态数据分页：前端只有当前页
/** 分页条的每页行数：动态数据分页为已显示的（还没有成功取数时同配置），其余为配置的 */
const pagerPageSize = computed(() =>
  isDynamicPage.value ? (shownPageSize.value ?? pageSize.value) : pageSize.value
)
const PAGER_HEIGHT = 32 // 分页条的高度：上下内边距 4px + 小号分页 24px
/**
 * 滚动列表的可视行数：分页且不自动滚动时为已显示页的每页行数，显示当前页全部行（超出组件高度时在表格区内上下滚动），
 * 改每页行数后随新页取数成功一起变化，「行数随高度」对这种手动翻页不生效；其余按配置的可视行数，
 * 开启「行数随高度」（setup.visFitHeight，旧大屏没有该项按关闭）时为组件高度减去表头（显示时）、分页条后能完整放下的行数，至少 1 行
 */
const rollVis = computed(() => {
  if (pageEnabled.value && !optionsSetUp.value.isRoll) {
    // 树形按根分页时一页的行数随子树大小变化，按当前显示的行数
    return treeActive.value ? Math.max(displayRows.value.length, 1) : pagerPageSize.value
  }
  if (!optionsSetUp.value.visFitHeight) {
    return optionsSetUp.value.vis
  }
  const rowHeight = Number(optionsSetUp.value.rowHeight) || 50
  let height = Number(optionsPosition.value.height) || 0
  if (optionsSetUp.value.isHeader) {
    height -= rowHeight
  }
  if (pageEnabled.value) {
    height -= PAGER_HEIGHT
  }
  return Math.max(1, Math.floor(height / rowHeight))
})
/** 滚到底时的动作（setup.rollEndAction）：refresh 定时刷新的新数据等滚完一轮再换上；nextPage 滚完当前页翻到下一页 */
const rollEndAction = computed(() => optionsSetUp.value.rollEndAction || 'none')
/** 传给滚动列表的参数：自动翻页时，当前页行数少、不滚动也按滚动间隔翻页 */
const rollOptions = computed(() => ({
  ...options,
  vis: rollVis.value,
  idleEnd: rollEndAction.value === 'nextPage' && pageEnabled.value
}))

// ========== 树形行（setup.treeIdKey、setup.treeParentKey，见 tableTree.ts） ==========

const treeConfig = computed(() => getTableTreeConfig(optionsSetUp.value)) // 树形配置：两个字段都填了才开启
/** 是否按树形显示：动态数据分页时后端按明细行分页、子树会被切开，不按树形显示（见 treeHint） */
const treeActive = computed(() => !!treeConfig.value && !isDynamicPage.value)
const treeIndent = computed(() => {
  const indent = Number(optionsSetUp.value.treeIndent)
  return indent >= 0 ? indent : 16
}) // 每层缩进的像素
/** 默认展开的层级：0 只显示根，不是非负整数（-1、旧大屏没有该项）时全部展开 */
const treeExpandDepth = computed(() => {
  const depth = Number(optionsSetUp.value.treeExpandDepth)
  return Number.isInteger(depth) && depth >= 0 ? depth : Infinity
})
// 点过展开、折叠的节点键（相对默认展开层级取反）；定时刷新保留，换数据、联动筛选、改配置时清空（见 initData）
const treeToggledKeys = shallowRef<Set<string>>(new Set())
/** 节点是否折叠：默认展开层级以下的节点折叠，点过的取反 */
function isTreeCollapsed(node: TableTreeRow) {
  return (
    node.hasChildren && node.depth >= treeExpandDepth.value !== treeToggledKeys.value.has(node.key)
  )
}

// 静态数据按根分页时当前页的树形行与全部数据的异常（showStaticPage 计算）：整棵树按全部行建，不按页重建
const staticTreePage = shallowRef<{ rows: TableTreeRow[]; issues: TableTreeIssue[] }>()
/** 当前的树形行（未按折叠过滤）及异常；不按树形显示时为 undefined */
const treeResult = computed(() => {
  if (!treeActive.value) {
    return undefined
  }
  if (pageEnabled.value) {
    return staticTreePage.value
  }
  return buildTreeRows(list.value || [], treeConfig.value!)
})
/** 表体显示的行：树形时按折叠过滤并带层级信息；index 用于奇偶行背景 */
const displayRows = computed<{ item: any; index: number; tree?: TableTreeRow }[]>(() => {
  const tree = treeResult.value
  if (!tree) {
    return (list.value || []).map((item, index) => ({ item, index }))
  }
  const collapsedKeys = new Set(tree.rows.filter(isTreeCollapsed).map((node) => node.key))
  return visibleTreeRows(tree.rows, collapsedKeys).map((node, index) => ({
    item: node.row,
    index,
    tree: node
  }))
})
/** 展开、折叠一个节点；自动滚动时滚动列表按新的行数重新开始 */
function toggleTreeNode(key: string) {
  const keys = new Set(treeToggledKeys.value)
  if (keys.has(key)) {
    keys.delete(key)
  } else {
    keys.add(key)
  }
  treeToggledKeys.value = keys
  if (optionsSetUp.value.isRoll) {
    hackResetFun()
  }
}

const treeHint = computed(() => {
  if (treeConfig.value && isDynamicPage.value) {
    return '树形：动态数据分页时按明细行分页，不按树形显示'
  }
  const issues = treeResult.value ? describeTreeIssues(treeResult.value.issues) : ''
  return issues ? '树形数据异常：' + issues + '（已升为根或挂成叶子显示）' : ''
}) // 设计器里的树形提示
/** 预览、分享不弹提示，只在控制台告警 */
watch(treeHint, (hint) => {
  if (hint && props.ispreview) {
    console.warn('[大屏表格]', hint)
  }
})
/** 导出的行：动态数据分页时为当前页（导出框写明范围，不为导出逐页拉取全部），其余为全部行 */
const exportRows = computed<any[]>(() => {
  if (pageEnabled.value && !isDynamicPage.value) {
    return staticRows.value
  }
  return list.value || []
})
const pagerStyle = computed(() => {
  const color = optionsSetUp.value.bodyColor
  return {
    '--el-pagination-bg-color': 'transparent',
    '--el-pagination-button-bg-color': 'transparent',
    '--el-pagination-button-disabled-bg-color': 'transparent',
    '--el-pagination-text-color': color,
    '--el-pagination-button-color': color,
    '--el-pagination-button-disabled-color': color
  }
})

/**
 * 静态数据分页：按当前页截取；页码超出（数据变少）时回到最后一页。
 * 树形时按根分页：总数为根的个数，一个根连同整棵子树在同一页
 */
function showStaticPage() {
  const tree = treeConfig.value ? buildTreeRows(staticRows.value, treeConfig.value) : undefined
  total.value = tree ? pageTreeByRoots(tree.rows, 1, 1).total : staticRows.value.length
  const lastPage = Math.max(1, Math.ceil(total.value / pageSize.value))
  if (pageNo.value > lastPage) {
    pageNo.value = lastPage
  }
  if (tree) {
    const rows = pageTreeByRoots(tree.rows, pageNo.value, pageSize.value).rows
    staticTreePage.value = { rows, issues: tree.issues }
    list.value = rows.map((node) => node.row)
  } else {
    staticTreePage.value = undefined
    const start = (pageNo.value - 1) * pageSize.value
    list.value = staticRows.value.slice(start, start + pageSize.value)
  }
  hackResetFun()
}

/**
 * 动态数据分页：向后端取 request 指定的一页，成功后页码、行、总数一起更新，并清除失败原因。
 * 数据变少、要的页已超出时改取最后一页。失败时保留已显示的页和失败的目标（pageRequest），显示失败原因，不改取全部数据
 *
 * @param refreshing 是否为定时刷新（重取已显示的页，见 refreshDynamicPage）
 */
function loadDynamicPage(request: PageRequest, refreshing = false) {
  pageRequest = request
  pageRefreshing = refreshing
  pageLoading.value = true
  queryEchartsDataPage(request.params, request.pageNo, request.pageSize).then(
    (res) => {
      if (pageRequest !== request) {
        return
      }
      const lastPage = Math.max(1, Math.ceil(res.total / request.pageSize))
      if (!res.list.length && request.pageNo > lastPage) {
        loadDynamicPage({ ...request, pageNo: lastPage })
        return
      }
      pageLoading.value = false
      pageError.value = ''
      // 定时刷新的是正在显示的同一页：不重建滚动列表，否则刷新间隔比滚完一轮短时永远到不了「滚到底」
      if (
        refreshing &&
        request.pageNo === pageNo.value &&
        request.pageSize === shownPageSize.value &&
        keepRollOnRefresh(res.list as AjDashboardDataRespVO, res.total)
      ) {
        return
      }
      pendingRows = undefined
      pendingTotal = undefined
      shownPageSize.value = request.pageSize
      pageNo.value = request.pageNo
      list.value = res.list
      total.value = res.total
      hackResetFun()
    },
    (error) => {
      if (pageRequest !== request) {
        return
      }
      pageLoading.value = false
      pageError.value = `第 ${request.pageNo} 页加载失败：${error?.message || '请稍后重试'}`
    }
  )
}

// 换页后表格区回到顶部（定时刷新同一页不动）
const pageArea = ref<HTMLElement>()
watch(pageNo, () => {
  if (pageArea.value) {
    pageArea.value.scrollTop = 0
  }
})

/**
 * 定时刷新：重取最近要显示的页（pageRequest）。成功时它就是已显示的页；失败时它是失败的目标
 * （如新筛选的第 1 页、翻到的第 2 页），刷新即按原目标重试，失败原因保留到成功为止。
 * 有翻页、筛选的请求在途时跳过，等它返回
 */
function refreshDynamicPage() {
  if (pageRequest && !pageLoading.value) {
    loadDynamicPage({ ...pageRequest }, true)
  }
}

/**
 * 动态数据分页定时刷新同一页时，尽量不打断滚动；返回 true 表示已处理、不必重建滚动列表：
 * - 取回的行、总数与正在显示的相同：不动
 * - 滚完再刷新、正在滚动：行和总数都等这一轮滚完再换上（见 handleRollEnd），行数不变也不即时切换
 * - 滚完翻页：总数立即更新（滚完时按它算下一页）；行数不变时原地换上新行，滚动位置和计时照常，
 *   真实变化即时可见；行数变了、正在滚动时等这一轮滚完（见 handleRollEnd），不从头滚
 * 其余（不处理、没开滚动）同原来，换上新行并重新开始滚动
 */
function keepRollOnRefresh(rows: any[], rowTotal: number) {
  if (rowTotal === total.value && isEqual(rows, list.value)) {
    pendingRows = undefined
    pendingTotal = undefined
    return true
  }
  if (!optionsSetUp.value.isRoll || rollEndAction.value === 'none') {
    return false
  }
  if (rollEndAction.value === 'refresh' && isRolling()) {
    pendingRows = rows
    pendingTotal = rowTotal
    return true
  }
  total.value = rowTotal
  if (rows.length === (list.value || []).length) {
    pendingRows = undefined
    list.value = rows
    return true
  }
  if (isRolling()) {
    pendingRows = rows
    return true
  }
  return false
}

/** 重试失败的页 */
function retryPage() {
  if (pageRequest) {
    loadDynamicPage({ ...pageRequest })
  }
}

// 滚到底时刷新（rollEndAction 为 refresh）：定时刷新取回、还没换上的行，等滚完一轮再换上
let pendingRows: any[] | undefined
// 动态数据分页「滚完再刷新」：与 pendingRows 一起等待的总数，滚完时一起换上
let pendingTotal: number | undefined

/** 换上等待中的刷新数据，按新的行数重新开始滚动 */
function applyPendingRows() {
  list.value = pendingRows
  if (pendingTotal !== undefined) {
    total.value = pendingTotal
  }
  pendingRows = undefined
  pendingTotal = undefined
  hackResetFun()
}

/** 滚动列表滚完一轮：换上等待中的刷新数据，或翻到下一页（最后一页之后回到第一页） */
function handleRollEnd() {
  if (rollEndAction.value === 'refresh' && pendingRows) {
    applyPendingRows()
    return
  }
  if (
    rollEndAction.value === 'nextPage' &&
    pageEnabled.value &&
    (!pageLoading.value || pageRefreshing)
  ) {
    const lastPage = Math.max(1, Math.ceil(total.value / pagerPageSize.value))
    if (lastPage > 1) {
      pendingRows = undefined // 等待中的同页刷新不再需要：直接翻到下一页
      handlePageChange(pageNo.value >= lastPage ? 1 : pageNo.value + 1)
    } else if (pendingRows) {
      // 刷新后总数只剩一页、不翻页：换上等待中的同页刷新，不停留在旧的行上
      applyPendingRows()
    }
  }
}

/** 点击页码 */
function handlePageChange(page: number) {
  if (!isDynamicPage.value) {
    pageNo.value = page
    showStaticPage()
  } else if (pageRequest) {
    loadDynamicPage({ ...pageRequest, pageNo: page })
  }
}
// 导出对话框相关数据
const exportDialogVisible = ref(false)
const exporting = ref(false)
const exportForm = reactive({
  fileName: '',
  format: 'excel'
})
// 设备检测变量
const isMobile = ref(false)
const screenWidth = ref(window.innerWidth)

// 渲染到滚动列表里的行：循环滚动且行数大于可视行数时加上副本（无缝滚动，见下）
const rollList = computed(() => {
  const rows = displayRows.value
  const vis = Number(rollVis.value) || 1
  // 连续平滑滚动、行数不足一屏且开启「不足一屏也滚动」：第 count 个起依次是第 0、1、2… 行的副本（按行循环），
  // 共 count + vis 个，滚到第 count 个时画面与开头相同，滚动列表在这里接回开头；副本保留原行的序号，奇偶背景一致
  if (isFillShort()) {
    return Array.from({ length: rows.length + vis }, (_, i) => rows[i % rows.length])
  }
  // 上循环、连续平滑滚动：末尾追加前 vis 行的副本
  if ((options.effect === 'topLoop' || options.effect === 'smooth') && rows.length > vis) {
    return rows.concat(rows.slice(0, vis))
  }
  // 下循环滚动：开头加上最后 vis 行的副本（滚动列表从第 vis 个开始显示）
  if (options.effect === 'bottomLoop' && rows.length > vis) {
    return rows.slice(-vis).concat(rows)
  }
  return rows
})
const styleObj = computed(() => {
  const allStyle = optionsPosition.value
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: allStyle.width + 'px',
    height: allStyle.height + 'px',
    left: allStyle.left + 'px',
    top: allStyle.top + 'px',
    background: optionsSetUp.value.tableBgColor
  }
})
const headerTableStyle = computed(() => {
  const headStyle = optionsSetUp.value
  return {
    'text-align': headStyle.textAlignHeader,
    'font-size': headStyle.fontSizeHeader + 'px',
    'font-weight': headStyle.headTextFontWeight,
    'font-style': headStyle.headTextFontStyle,
    'font-family': headStyle.headTextFontFamily,
    'border-style': headStyle.isLine ? 'solid' : 'none',
    'border-width': headStyle.borderWidth + 'px',
    'border-color': headStyle.borderColor,
    'line-height': headStyle.rowHeight + 'px',
    display: headStyle.isHeader ? 'block' : 'none',
    color: headStyle.headColor,
    'background-color': headStyle.headBackColor
  }
})
const bodyTableStyle = computed(() => {
  const bodyStyle = optionsSetUp.value
  return {
    'text-align': bodyStyle.textAlignBody,
    'font-size': bodyStyle.fontSizeBody + 'px',
    'font-weight': bodyStyle.bodyTextFontWeight,
    'font-style': bodyStyle.bodyTextFontStyle,
    'font-family': bodyStyle.bodyTextFontFamily,
    'border-style': bodyStyle.isLine ? 'solid' : 'none',
    'border-width': bodyStyle.borderWidth + 'px',
    'border-color': bodyStyle.borderColor,
    color: bodyStyle.bodyColor
  }
})
const exportButtonStyle = computed(() => {
  // 根据表头字体大小动态计算按钮大小
  const headerFontSize = parseInt(optionsSetUp.value.fontSizeHeader || 16)

  // 计算图标尺寸，基于表头字体大小
  const iconSize = Math.max(14, Math.min(24, headerFontSize * 1.1))

  // 计算按钮高度，略大于图标尺寸
  const buttonHeight = Math.round(iconSize * 1.8)

  return {
    height: `${buttonHeight}px`,
    fontSize: `${iconSize}px`
  }
})
const exportButtonContainerStyle = computed(() => {
  // 计算按钮容器的位置，使其恰好超出表头几个像素：按钮高度 + 5px 的间距
  const buttonHeight = parseInt(exportButtonStyle.value.height)
  return {
    top: `-${buttonHeight + 5}px`
  }
})
// 对话框宽度
const dialogWidth = computed(() => {
  if (isMobile.value) {
    return '100%'
  } else if (screenWidth.value < 768) {
    return '90%'
  } else if (screenWidth.value < 992) {
    return '80%'
  } else if (screenWidth.value < 1200) {
    return '60%'
  } else {
    return '420px'
  }
})

/** 强制刷新滚动列表，按新的行数、参数重新开始 */
function hackResetFun() {
  hackReset.value = false
  nextTick(() => {
    hackReset.value = true
  })
}

/** 按配置设置滚动参数 */
function handlerRollFn() {
  const rollSet = optionsSetUp.value
  options.autoPlay = rollSet.isRoll
  options.effect = rollSet.effect
  options.interTime = rollSet.interTime
  options.delayTime = rollSet.delayTime
  options.scroll = rollSet.scroll
  options.speed = rollSet.smoothSpeed
  // 旧大屏没有这两项：悬停暂停按开启（同原来），不足一屏按不滚动（同原来）
  options.pauseOnHover = rollSet.rollPauseOnHover !== false
  options.fillShort = !!rollSet.rollFillShort
  hackResetFun()
}

/** 数据解析；也是联动目标收到消息时的处理 */
function setOptionsData(e?, paramsConfig?) {
  // 联动目标收到消息：先把联动值写进取数参数 contextData（即 props.value 里的真实参数）。
  // 有值变化时由下方对 props.value 的深度监听统一重新取数；没有变化（如相同参数再次查询）时监听不触发，
  // 由这里接着取一次。同一次联动只请求一次；变化的判断同 Vue（Object.is）。静态数据、没有对应参数时不取数
  // 没有选数据集（dynamicData 为空串、空对象）时不取数，也不改写它
  const hasDataSet = !!optionsData.value.dynamicData?.setCode
  if (e) {
    if (!hasDataSet) {
      return
    }
    const contextData = optionsData.value.dynamicData.contextData || {}
    const keys = (paramsConfig || [])
      .map((conf) => conf.targetKey)
      .filter((key) => key in contextData)
    const before = keys.map((key) => contextData[key])
    mapLinkageParams(e, paramsConfig)
    const changed = keys.some((key, i) => !Object.is(contextData[key], before[i]))
    if (changed || !keys.length || optionsData.value.dataType === 'staticData') {
      return
    }
  }
  stopRefresh() // 先停掉上一次的定时任务，避免重复刷新
  pendingRows = undefined
  pendingTotal = undefined
  // 之前在途的分页请求作废；分页时换数据、联动、筛选都回到第一页
  pageRequest = undefined
  pageLoading.value = false
  pageError.value = ''
  const tableData = optionsData.value
  if (tableData.dataType == 'staticData') {
    pageNo.value = 1
    shownPageSize.value = undefined
    if (pageEnabled.value) {
      staticRows.value = Array.isArray(tableData.staticData) ? tableData.staticData : []
      showStaticPage()
    } else {
      list.value = tableData.staticData
    }
    return
  }
  if (!hasDataSet) {
    pageNo.value = 1
    shownPageSize.value = undefined
    list.value = []
    total.value = 0
    return
  }
  const dynamicData = mapLinkageParams(e, paramsConfig)
  if (pageEnabled.value) {
    // 动态数据分页：取第一页，成功后页码才回到 1；预览时按刷新时间定时刷新已显示的页（设计器里只取一次）
    loadDynamicPage({ params: dynamicData, pageNo: 1, pageSize: pageSize.value })
    if (props.ispreview) {
      startRefresh(refreshDynamicPage, tableData.refreshTime)
    }
  } else {
    let firstLoad = true // 这次换数据后的第一次取数立即显示，之后的定时刷新才按「滚到底时刷新」等待
    loadDynamicData(dynamicData, tableData.refreshTime, (res) => {
      // 返回前已改成静态数据或分页：丢弃
      if (optionsData.value.dataType == 'staticData' || pageEnabled.value) {
        return
      }
      const refreshing = !firstLoad
      firstLoad = false
      // 定时刷新取回的行与正在显示的相同时不重建滚动列表：重建会让自动滚动回到第一行，
      // 刷新间隔比滚完一轮短时，预览里表格一直滚不下去
      if (isEqual(res, list.value)) {
        pendingRows = undefined
        return
      }
      // 滚到底时刷新：正在自动滚动时，新数据等滚完这一轮再换上（见 handleRollEnd），不打断滚动
      if (refreshing && rollEndAction.value === 'refresh' && isRolling()) {
        pendingRows = res
        return
      }
      list.value = res
      hackResetFun()
    })
  }
}

/** 连续平滑滚动、开启「不足一屏也滚动」且有行、行数不超过可视行数：按行循环补足后滚动（与 RollList 的 fillShort 一致） */
function isFillShort() {
  return (
    !!optionsSetUp.value.isRoll &&
    options.effect === 'smooth' &&
    !!options.fillShort &&
    displayRows.value.length > 0 &&
    displayRows.value.length <= (Number(rollVis.value) || 1)
  )
}

/** 表体是否在自动滚动：开启滚动且行数多于可视行数，或平滑滚动补足一屏 */
function isRolling() {
  return (
    (!!optionsSetUp.value.isRoll && displayRows.value.length > (Number(rollVis.value) || 1)) ||
    isFillShort()
  )
}

/** 初始化表格 */
function initData() {
  treeToggledKeys.value = new Set()
  handlerRollFn()
  header.value = optionsSetUp.value.dynamicAddTable
  setOptionsData()
}

const JUSTIFY_CONTENT = { left: 'flex-start', center: 'center', right: 'flex-end' } // 单元格是 flex 容器，按对齐方式设置 justify-content

/** 表头的列对齐：列设置了对齐方式时覆盖「表头设置」的文字位置，没设置时跟随它 */
function headerAlign(column) {
  return column.align ? { 'text-align': column.align } : {}
}

/** 表体的列对齐：列的对齐方式优先，没设置时跟随「表体设置」的文字位置；老配置没有文字位置时同原来居中 */
function bodyAlign(column) {
  const align = column.align || optionsSetUp.value.textAlignBody
  return { 'text-align': align, 'justify-content': JUSTIFY_CONTENT[align] || 'center' }
}

/** 计算 奇偶背景色 */
function bodyTable(index) {
  return {
    'background-color': index % 2 ? optionsSetUp.value.eventColor : optionsSetUp.value.oldColor
  }
}

/** 行高样式 */
function tableRowHeight() {
  return {
    height: optionsSetUp.value.rowHeight ? optionsSetUp.value.rowHeight + 'px' : options.rowHeight
  }
}

/** 文本单元格的悬浮提示：与单元格显示的文字相同（对象、数组按 JSON），空值不提示 */
function toCellTitle(value) {
  return value === null || value === undefined ? undefined : toDisplayString(value)
}

/** 列宽样式 */
function tableFiledWidth(index) {
  const styleJson: Record<string, any> = {}
  if (optionsSetUp.value.dynamicAddTable[index].width) {
    styleJson['width'] = optionsSetUp.value.dynamicAddTable[index].width
  }
  return styleJson
}

/** 设备类型检测 */
function checkDeviceType() {
  screenWidth.value = window.innerWidth
  isMobile.value = screenWidth.value <= 576
}

/** 打开导出对话框前先检查设备类型 */
function openExportDialog() {
  if (exportRows.value.length === 0) {
    message.warning('没有数据可导出')
    return
  }

  // 重新检查设备类型
  checkDeviceType()

  // 设置默认文件名（表格名称+日期时间）
  const now = new Date()
  const dateStr = `${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}`
  const timeStr = `${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}`

  // 准备对话框数据
  exportForm.fileName = `表格数据_${dateStr}_${timeStr}`
  exportForm.format = 'excel' // 默认选择Excel格式

  // 显示导出对话框
  exportDialogVisible.value = true
}

/** 确认导出：文件名不能为空，按所选格式导出 */
function confirmExport() {
  // 检查文件名是否为空
  if (!exportForm.fileName || exportForm.fileName.trim() === '') {
    message.warning('请输入文件名')
    return
  }

  // 设置导出中状态
  exporting.value = true

  // 根据选择的格式执行不同的导出方法
  try {
    if (exportForm.format === 'excel') {
      doExportExcel()
    } else {
      doExportCSV()
      // 只有CSV导出直接在这里显示成功消息和关闭对话框
      message.success('导出成功')
      exportDialogVisible.value = false
      exporting.value = false
    }
  } catch (error) {
    console.error('导出失败:', error)
    message.error('导出失败，请重试')
    exporting.value = false
  }
}

/** 导出 Excel */
function doExportExcel() {
  try {
    // 准备数据：表头和内容
    const tableHeaders = header.value.map((header) => header.name)

    // 二维行数据，按列顺序从列表数据映射；HTML 列导出净化后的可见文字（br 为换行），其余列原值
    const rows = exportRows.value.map((row) =>
      header.value.map((column) =>
        isHtmlColumn(column) ? toTableHtmlText(row[column.key]) : row[column.key]
      )
    )

    // 列宽：标题和内容的最大长度 + 2，最大 50 个字符
    const colWidths = tableHeaders.map((header, index) => {
      const headerLength = header ? header.toString().length : 0
      let maxLength = headerLength
      rows.forEach((row) => {
        const cellValue = row[index]
        const cellLength = cellValue ? cellValue.toString().length : 0
        maxLength = Math.max(maxLength, cellLength)
      })
      return Math.min(50, maxLength + 2)
    })

    // 零依赖写出 xlsx，工作表名固定为「数据表」
    const blob = buildXlsxBlob(tableHeaders, rows, { sheetName: '数据表', colWidths })

    // 导出文件，使用用户指定的文件名
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${exportForm.fileName}.xlsx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(link.href)

    // 导出成功
    message.success('导出成功')
    exportDialogVisible.value = false
    exporting.value = false
  } catch (err) {
    console.error('导出Excel失败:', err)
    message.error('导出Excel失败，请重试')
    exporting.value = false
  }
}

/** 导出 CSV */
function doExportCSV() {
  // 准备表头和数据
  const tableHeaders = header.value.map((header) => header.name)

  // 创建CSV内容
  let csvContent = '\uFEFF' // 添加BOM标记以支持中文

  // 添加表头
  csvContent += tableHeaders.join(',') + '\r\n'

  // 添加数据行
  exportRows.value.forEach((row) => {
    const rowValues = header.value.map((column) => {
      // HTML 列：取净化后的可见文字，防公式误识别后固定加引号作为一个字段（文字可能以 br 转成的换行开头）
      const cell = isHtmlColumn(column) ? toTableHtmlText(row[column.key]) : row[column.key]
      if (isHtmlColumn(column) && typeof cell === 'string') {
        return `"${escapeCsvFormula(cell).replace(/"/g, '""')}"`
      }
      // 其余列原值；HTML 列中不是字符串的值（空、数字、布尔）同样走原逻辑
      const value = cell !== undefined && cell !== null ? cell : ''
      // 如果值包含逗号、引号或换行符，需要用引号包裹并转义内部引号
      if (
        typeof value === 'string' &&
        (value.includes(',') || value.includes('"') || value.includes('\n'))
      ) {
        return `"${value.replace(/"/g, '""')}"`
      }
      return value
    })
    csvContent += rowValues.join(',') + '\r\n'
  })

  // 创建Blob对象
  const blob = new Blob([csvContent], {
    type: 'text/csv;charset=utf-8'
  })

  // 创建下载链接，使用用户指定的文件名
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${exportForm.fileName}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

watch(
  () => props.value,
  () => initData(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  initData()
  registerLinkageTarget() // 联动-目标组件逻辑
  checkDeviceType()
  // 添加窗口大小变化监听
  window.addEventListener('resize', checkDeviceType)
})

/** 卸载 */
onBeforeUnmount(() => {
  // 移除窗口大小变化监听（动态数据刷新定时器由 useWidget 在卸载时清理）
  window.removeEventListener('resize', checkDeviceType)
})
</script>

<template>
  <!-- 分页时上下排列：表格区占剩余高度、内容超出时可上下滚动看完当前页，分页条在下方占自己的高度；不分页时同原来 -->
  <div :class="pageEnabled ? 'flex flex-col' : ''" :style="styleObj">
    <div ref="pageArea" :class="pageEnabled ? 'min-h-0 flex-1 overflow-y-auto' : ''">
      <roll-list
        v-if="hackReset"
        :options="rollOptions"
        :count="displayRows.length"
        :row-height="tableRowHeight().height"
        @end="handleRollEnd"
      >
        <!--表头-->
        <template #head>
          <div class="w-full flex flex-row">
            <div
              v-for="(item, index) in header"
              :key="index"
              class="h-50px w-full leading-50px"
              :style="[
                headerTableStyle,
                tableFiledWidth(index),
                tableRowHeight(),
                headerAlign(item)
              ]"
            >
              {{ item.name }}
            </div>
          </div>
        </template>
        <!--数据（上循环、连续平滑滚动时末尾追加前 vis 行的副本，下循环时开头加上最后 vis 行的副本，用于无缝滚动；
            平滑滚动「不足一屏也滚动」时按行循环补足一屏再加副本）-->
        <template #default>
          <li
            v-for="(row, rowIdx) in rollList"
            :key="rowIdx"
            class="h-50px flex flex-row"
            :style="tableRowHeight()"
          >
            <!-- 列的条件样式（见 tableCondition.ts）排在最后，命中时覆盖表体文字颜色和奇偶行背景；
               min-w-0：单行省略时长文本不把未指定宽度的列撑宽，各列同表头等分；水平位置见 bodyAlign -->
            <div
              v-for="(itemChild, idx) in header"
              :key="idx"
              class="min-w-0 w-full flex flex-wrap items-center"
              :class="row.tree && idx === 0 ? '!flex-nowrap' : ''"
              :style="[
                bodyTableStyle,
                bodyTable(row.index),
                tableFiledWidth(idx),
                tableRowHeight(),
                bodyAlign(itemChild),
                getTableConditionStyle(itemChild.conditions, row.item[itemChild.key])
              ]"
            >
              <!-- 树形行：首列按层级缩进，有子节点的行显示展开、折叠图标（叶子留同宽空位，同层对齐） -->
              <span
                v-if="row.tree && idx === 0"
                class="inline-flex shrink-0 items-center"
                :style="{ paddingLeft: row.tree.depth * treeIndent + 'px' }"
              >
                <span
                  v-if="row.tree.hasChildren"
                  class="inline-flex h-16px w-16px cursor-pointer items-center justify-center"
                  :title="isTreeCollapsed(row.tree) ? '展开' : '折叠'"
                  @click.stop="toggleTreeNode(row.tree.key)"
                >
                  <Icon :icon="isTreeCollapsed(row.tree) ? 'ep:caret-right' : 'ep:caret-bottom'" />
                </span>
                <span v-else class="inline-block w-16px"></span>
              </span>
              <!-- 显示方式为 HTML 且值是字符串时按净化后的 HTML 渲染，其余同原来按文本显示；
                 HTML 限制在单元格宽高内，换行多时超出部分隐藏，不盖住下一行 -->
              <span
                v-if="isHtmlColumn(itemChild) && typeof row.item[itemChild.key] === 'string'"
                v-table-html="row.item[itemChild.key]"
                class="max-h-full max-w-full overflow-hidden"
              ></span>
              <!-- 显示方式为图片：只把可信地址作为 img 的 src，空值、地址无效、加载失败显示文字（见 TableImageCell） -->
              <table-image-cell
                v-else-if="isImageColumn(itemChild)"
                :value="row.item[itemChild.key]"
                :alt="itemChild.name"
              />
              <!-- 文本同样限制在单元格内、不盖住下一行：默认单行，超出显示省略号；开启「文字换行」时在行高内折行，
                 超出部分隐藏。悬浮显示全文 -->
              <span
                v-else
                class="max-h-full max-w-full overflow-hidden"
                :class="optionsSetUp.bodyTextWrap ? 'break-words' : 'truncate'"
                :title="toCellTitle(row.item[itemChild.key])"
              >
                {{ row.item[itemChild.key] }}
              </span>
            </div>
          </li>
        </template>
      </roll-list>
    </div>

    <!-- 树形提示只在设计器里显示：数据里的缺父、环、重复编号汇总；动态数据分页时不按树形显示 -->
    <div
      v-if="!ispreview && treeHint"
      class="shrink-0 truncate px-6px py-2px text-12px text-[#e6a23c]"
      :title="treeHint"
    >
      {{ treeHint }}
    </div>

    <!-- 分页（setup.pageEnabled 开启时）：在表格下方，文字颜色跟随表体文字颜色。
         页码是已显示的页：翻页取数成功后才和行、总数一起更新；失败时显示原因，可再点页码或「重试」 -->
    <div
      v-if="pageEnabled"
      class="flex shrink-0 items-center justify-end gap-8px px-6px py-4px text-12px"
      :style="{ color: optionsSetUp.bodyColor }"
    >
      <span v-if="pageError" class="min-w-0 truncate" :title="pageError">{{ pageError }}</span>
      <span v-if="pageError" class="shrink-0 cursor-pointer underline" @click="retryPage"
        >重试</span
      >
      <!-- 颜色变量定义在 .el-pagination 自身上，覆盖值要写在同一元素上 -->
      <el-pagination
        :style="pagerStyle"
        size="small"
        layout="total, prev, pager, next"
        :current-page="pageNo"
        :page-size="pagerPageSize"
        :pager-count="5"
        :total="total"
        @current-change="handlePageChange"
      />
    </div>

    <!-- 导出按钮，仅在预览模式显示；高度、字号随表头字号计算，其余为固定样式 -->
    <div
      v-if="ispreview && optionsSetUp.showExportButton"
      class="absolute right-10px z-100"
      :style="exportButtonContainerStyle"
    >
      <div
        class="flex cursor-pointer items-center justify-center rounded-4px bg-[rgb(39_174_96/90%)] px-12px text-white shadow-[0_2px_12px_0_rgb(0_0_0/10%)] transition-all duration-300 hover:scale-105 hover:bg-[rgb(39_174_96)]"
        :style="exportButtonStyle"
        @click="openExportDialog"
      >
        <span class="text-14px font-500">导出</span>
      </div>
    </div>

    <!-- 导出对话框 -->
    <el-dialog
      title="导出表格数据"
      v-model="exportDialogVisible"
      :width="dialogWidth"
      :fullscreen="isMobile"
      :close-on-click-modal="false"
      center
      append-to-body
      :z-index="9999"
      class="aj-dashboard-table-export-dialog"
    >
      <el-form :model="exportForm" label-width="100px" size="small">
        <el-form-item label="文件名称">
          <el-input v-model="exportForm.fileName" placeholder="请输入文件名称" clearable />
        </el-form-item>
        <el-form-item label="导出格式">
          <el-radio-group v-model="exportForm.format">
            <el-radio value="excel">Excel格式(.xlsx)</el-radio>
            <el-radio value="csv">CSV格式(.csv)</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <div class="mt-5px rounded-4px bg-[#f5f7fa] px-15px py-10px">
            <p class="mx-0 my-5px flex items-center text-13px text-[#606266]">
              <Icon icon="ep:info-filled" class="mr-5px text-[#409eff]" /> 表格名称：数据表
            </p>
            <!-- 动态数据分页时只有当前页在前端，导出当前页并写明范围；其余情况导出全部行 -->
            <p v-if="isDynamicPage" class="mx-0 my-5px flex items-center text-13px text-[#606266]">
              <Icon icon="ep:tickets" class="mr-5px text-[#409eff]" /> 导出范围：当前第
              {{ pageNo }} 页 {{ exportRows.length }}行 {{ header.length }}列（共 {{ total }} 行）
            </p>
            <p v-else class="mx-0 my-5px flex items-center text-13px text-[#606266]">
              <Icon icon="ep:tickets" class="mr-5px text-[#409eff]" /> 数据总量：{{
                exportRows.length
              }}行 {{ header.length }}列
            </p>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button size="small" @click="exportDialogVisible = false">取 消</el-button>
          <el-button size="small" type="primary" @click="confirmExport" :loading="exporting"
            >确定导出</el-button
          >
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss">
/*
 * 导出对话框：append-to-body 后对话框不在本组件 DOM 下，scoped 的 :deep 匹配不到，这里不用 scoped，
 * 全部限定在对话框自身的专属类 .aj-dashboard-table-export-dialog 下，只作用于本组件的导出对话框
 * 窄屏（≤ 576px）由 fullscreen 属性切到全屏，下面按 Element Plus 的 .is-fullscreen 调整内部布局，宽高仍由 Element Plus 控制
 */
.el-dialog.aj-dashboard-table-export-dialog {
  padding: 0;
  border-radius: 6px;
  box-shadow: 0 3px 10px rgb(0 0 0 / 30%);

  @media screen and (width <= 768px) {
    .el-form-item__label {
      width: 80px !important;
    }

    .el-radio-group {
      flex-wrap: wrap;
    }
  }

  .el-dialog__header {
    padding: 15px 20px;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .el-dialog__body {
    padding: 20px;
  }

  .el-dialog__footer {
    padding: 10px 20px 15px;
    border-top: 1px solid var(--el-border-color-lighter);
  }

  .el-form-item {
    margin-bottom: 15px;
  }

  &.is-fullscreen {
    display: flex;
    flex-direction: column;
    border-radius: 0;

    .el-dialog__body {
      min-height: 0;
      padding: 15px;
      overflow-y: auto;
      flex: 1;
    }

    .el-radio-group {
      display: flex;
      flex-direction: column;
      align-items: flex-start;

      .el-radio {
        margin-right: 0;
        margin-bottom: 10px;
      }
    }
  }
}
</style>
