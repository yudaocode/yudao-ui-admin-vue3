<template>
  <div v-loading="loading" class="relative wh-full">
    <!-- 不加 sandbox：加了会变成不同源，宿主就无法直接调 iframe 里的 luckysheet 接口 -->
    <iframe
      v-if="srcdoc"
      ref="iframeRef"
      class="block wh-full border-0"
      title="Excel 表格"
      referrerpolicy="no-referrer"
      :srcdoc="srcdoc"
      @load="handleLoad"
    ></iframe>
    <el-alert
      v-if="errorMessage"
      class="absolute left-16px right-16px top-16px !w-auto"
      type="error"
      show-icon
      :closable="false"
      :title="errorMessage"
    />
  </div>
</template>

<script setup lang="ts">
/**
 * Luckysheet 隔离容器。
 *
 * Luckysheet 及其图表插件依赖 jQuery、Vue 2、Vuex、Element UI 2、ECharts 4，全是全局脚本和全局样式，
 * 所以整个放进同源 iframe 里运行（srcdoc，资源来自自托管的资源包），宿主通过 iframe.contentWindow 调用它的接口：
 * 宿主 window 上没有 luckysheet、Vue、$、jQuery、ELEMENT、echarts 等全局变量，宿主 document.head 里没有
 * 任何 <link>、<style>、<script>；组件卸载时销毁表格并移除 iframe，旧运行时随 iframe 一起回收。
 *
 * 资源根与宿主页面不同源（CDN 场景）时：srcdoc 文档仍与宿主同源，脚本样式以 crossorigin="anonymous" + integrity
 * 加载，CDN 必须返回 CORS 头（Access-Control-Allow-Origin）。Luckysheet 创建的深拷贝 Worker 用 data: URL，
 * 理论上与资源根是否同源无关，但跨源场景没有实际验证过。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  buildLuckysheetSrcdoc,
  loadLuckysheetManifest,
  resolveLuckysheetBaseUrl
} from './luckysheetAssets'
import { installLuckysheetClipboard } from './luckysheetClipboard'

defineOptions({ name: 'AjLuckysheetFrame' })

const props = withDefaults(defineProps<{ timeout?: number }>(), { timeout: 60000 })
const emit = defineEmits<{
  (e: 'ready'): void
  (e: 'error', error: Error): void
}>()

/** iframe 内 window 上与本组件相关的部分（只在 iframe 里存在） */
type FrameWindow = Window &
  typeof globalThis & {
    luckysheet?: any
    LuckyExcel?: any
    chartmix?: any
    __ajLoadErrors?: string[]
    __ajOnLoadError?: (url: string) => void
  }

const iframeRef = ref<HTMLIFrameElement>()
const srcdoc = ref('')
const loading = ref(true)
const errorMessage = ref('')

let frameError: Error | null = null
let isReady = false
let destroyed = false
let timer: ReturnType<typeof setTimeout> | undefined
let resolveReady: () => void = () => {}
let rejectReady: (error: Error) => void = () => {}
const readyPromise = new Promise<void>((resolve, reject) => {
  resolveReady = resolve
  rejectReady = reject
})
// 没有调用方等待时不触发未处理的 Promise 拒绝；错误已通过 emit('error') 与界面提示给出
readyPromise.catch(() => {})

const fail = (message: string) => {
  if (destroyed || frameError) return
  frameError = new Error(message)
  errorMessage.value = message
  loading.value = false
  clearTimeout(timer)
  rejectReady(frameError)
  emit('error', frameError)
}

const getFrameWindow = (): FrameWindow | null =>
  (iframeRef.value?.contentWindow as FrameWindow | null) ?? null

/** iframe 加载完成：确认脚本都执行成功（完整性校验失败的脚本不会执行） */
const handleLoad = () => {
  if (destroyed || isReady || frameError) return
  const win = getFrameWindow()
  if (!win) return
  const failed = win.__ajLoadErrors ?? []
  if (failed.length > 0) {
    fail(`Excel 组件资源加载失败（可能是文件缺失或完整性校验未通过）：${failed.join('、')}`)
    return
  }
  if (!win.luckysheet || !win.LuckyExcel) {
    fail('Excel 组件资源加载失败：未能初始化表格运行环境，请检查资源目录与浏览器控制台')
    return
  }
  // 动态加载的图表插件依赖失败时，回调到这里
  win.__ajOnLoadError = (url: string) => {
    fail(`Excel 图表组件资源加载失败（可能是文件缺失或完整性校验未通过）：${url}`)
  }
  // 复制粘贴的换行、富文本标准化（上游 ICC9BM、ICCAAJ），见 luckysheetClipboard
  installLuckysheetClipboard(win)
  isReady = true
  loading.value = false
  clearTimeout(timer)
  resolveReady()
  emit('ready')
}

const init = async () => {
  timer = setTimeout(() => fail('Excel 组件加载超时，请检查网络或资源目录配置'), props.timeout)
  const baseUrl = resolveLuckysheetBaseUrl()
  try {
    const manifest = await loadLuckysheetManifest(baseUrl)
    if (destroyed) return
    srcdoc.value = buildLuckysheetSrcdoc({ baseUrl, manifest })
  } catch (error) {
    fail(`Excel 组件资源清单加载失败（${baseUrl}manifest.json）：${(error as Error).message}`)
  }
}

/** 把宿主里的数据转成 iframe 的 realm（jQuery 的 extend、instanceof 判断等跨 realm 不可靠），函数保持原样 */
const toFrameRealm = (win: FrameWindow, value: any): any => {
  if (typeof value === 'function' || value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) {
    const list = new win.Array()
    value.forEach((item) => list.push(toFrameRealm(win, item)))
    return list
  }
  const proto = Object.getPrototypeOf(value)
  if (proto !== Object.prototype && proto !== null) return value // File、Date 等原样透传
  const object = new win.Object()
  for (const key of Object.keys(value)) {
    object[key] = toFrameRealm(win, value[key])
  }
  return object
}

/** 把 iframe 里的数据转回宿主 realm（经 JSON），避免宿主持有 iframe 里的对象；转换失败时原样返回 */
const toHostRealm = <T = any,>(win: FrameWindow, value: any): T => {
  try {
    const text = win.JSON.stringify(value)
    return (text === undefined ? undefined : JSON.parse(text)) as T
  } catch {
    return value as T
  }
}

/** 等 iframe 就绪后取它的 window；已销毁或运行环境缺失时抛错 */
const getReadyWindow = async (): Promise<FrameWindow & { luckysheet: any }> => {
  await readyPromise
  const win = getFrameWindow()
  if (!win || !win.luckysheet || !isReady) {
    throw new Error('Excel 表格尚未就绪')
  }
  return win as FrameWindow & { luckysheet: any }
}

/** 销毁 iframe 里当前的表格；表格可能尚未创建，忽略异常 */
const destroySheet = () => {
  try {
    getFrameWindow()?.luckysheet?.destroy()
  } catch {
    // 忽略：表格可能尚未创建
  }
}

/** 创建表格。options.hook 里的回调函数直接传入；container 固定为 iframe 内的 luckysheet */
const create = async (options: Record<string, any>) => {
  const win = await getReadyWindow()
  const frameOptions = toFrameRealm(win, { ...options, container: 'luckysheet' })
  win.luckysheet.create(frameOptions)
}

/** 销毁当前表格（忽略异常） */
const destroy = async () => destroySheet()

/**
 * 取全部工作表（含 celldata、config 等，宿主 realm 的副本）。
 * 先提交正在编辑的单元格：在宿主页面点按钮时 iframe 里的输入框不会失焦提交，不提交的话取到的还是修改前的值。
 * exitEditMode 与在单元格里按回车相同，不在编辑时什么也不做
 */
const getAllSheets = async () => {
  const win = await getReadyWindow()
  win.luckysheet.exitEditMode?.()
  return toHostRealm<any[]>(win, win.luckysheet.getAllSheets())
}

/** 设置单元格的值；v 可以是字符串，也可以是 { auto: '1' } 这样的对象 */
const setCellValue = async (r: number, c: number, v: any) => {
  const win = await getReadyWindow()
  return win.luckysheet.setCellValue(r, c, toFrameRealm(win, v))
}

/** 容器大小变化后重新计算表格大小 */
const resize = async () => {
  ;(await getReadyWindow()).luckysheet.resize()
}

/**
 * 信息栏的工作簿标题设为只读：标题显示报表管理里的报表名称，保存只提交工作表（content），
 * 在表格里改标题不会保存，名称到报表管理里修改
 */
const setTitleReadonly = async () => {
  const win = await getReadyWindow()
  win.document.getElementById('luckysheet_info_detail_input')?.setAttribute('readonly', 'readonly')
}

/** 查看器里只读图表的样式：隐藏编辑、删除、最大化按钮与缩放手柄 */
const VIEWER_CHART_STYLE_ID = 'aj-viewer-chart-readonly'
const VIEWER_CHART_STYLE =
  '.luckysheet-modal-dialog-chart .luckysheet-modal-dialog-controll,' +
  '.luckysheet-modal-dialog-chart .luckysheet-modal-dialog-resize{display:none!important}'

/** chartData 行列互换（短行按 null 补齐），按转置方向重画用 */
const transposeChartData = (data: any[][]) => {
  const columnCount = data.reduce((max, line) => Math.max(max, line?.length || 0), 0)
  return Array.from({ length: columnCount }, (_, c) => data.map((line) => line?.[c] ?? null))
}

/**
 * chartmix 的系列顺序 chartDataSeriesOrder（{原系列下标: 显示位置, length: 系列数}，作者在设置面板里拖动得到）：
 * 是 count 个系列的排列、且不是原顺序时，返回第 p 位的原系列下标；否则返回 null（按原顺序画）
 */
const seriesPositions = (order: any, count: number) => {
  if (!order || order.length !== count || count <= 0) return null
  const positions: number[] = Array.from({ length: count }, () => -1)
  for (let i = 0; i < count; i++) {
    const position = order[i]
    if (
      !Number.isInteger(position) ||
      position < 0 ||
      position >= count ||
      positions[position] >= 0
    ) {
      return null
    }
    positions[position] = i
  }
  return positions.some((index, position) => index !== position) ? positions : null
}

/**
 * 按后端给出的 chartData、标题行列与转置重画一个图表。
 * 不用 chartmix 的 changeChartRange：它按 chartData 重新识别标题行列，并把转置（rangeConfigCheck）清成 false，
 * 作者勾选的转置、自定义的标题行列都会丢失。这里改用 changeChartCellData（沿用 chartOptions 里的标题行列、数据区域）：
 * 1. 先把后端给出的数据区域、标题行列写进 chartmix 的图表设置；转置时把 chartData 行列互换、标题行列对调后再生成，
 *    结果同 chartmix 设置面板里勾选转置（不转置按列出系列，转置按行出系列）
 * 2. 系列顺序：changeChartCellData 会把 chartDataSeriesOrder 重置为原顺序。作者拖动过顺序（后端在系列数不变时原样返回）时，
 *    先按作者的顺序排好内容列再生成，画出的系列、图例顺序同作者设置（饼图画排在第一位的系列，同 chartmix），
 *    再把 chartmix 记下的系列缓存还原成原系列下标、配回作者的顺序（同在设置面板里拖动后的状态）；
 *    没有系列标题时，默认名称（系列1、系列2…）按原系列下标取，随系列一起排序
 * 3. 重画后放回后端给出的 chartData、标题行列、转置、区域划分与系列顺序，图表设置与返回的工作簿一致
 *
 * @return 是否已按后端设置重画；chartmix 缺少所需接口、设置不全时返回 false，由调用方退回 changeChartRange
 */
const redrawChart = (win: FrameWindow, chartId: string, options: any) => {
  const chartmix = win.chartmix?.default
  if (
    typeof chartmix?.changeChartCellData !== 'function' ||
    typeof chartmix?.getChartJson !== 'function' ||
    !options.rangeRowCheck ||
    !options.rangeColCheck
  ) {
    return false
  }
  // 后端给出的值先复制一份（iframe 里的对象），chartmix 生成时会改写图表设置
  const saved = win.JSON.parse(
    win.JSON.stringify({
      rangeArray: options.rangeArray,
      rangeTxt: options.rangeTxt,
      chartData: options.chartData,
      rangeRowCheck: options.rangeRowCheck,
      rangeColCheck: options.rangeColCheck,
      rangeConfigCheck: !!options.rangeConfigCheck,
      rangeSplitArray: options.rangeSplitArray,
      ...(options.chartDataSeriesOrder
        ? { chartDataSeriesOrder: options.chartDataSeriesOrder }
        : {})
    })
  )
  const stored = chartmix.getChartJson(chartId)
  if (!stored) return false
  const transpose = saved.rangeConfigCheck
  const columnCheck = transpose ? saved.rangeRowCheck : saved.rangeColCheck
  Object.assign(stored, {
    rangeArray: saved.rangeArray,
    rangeTxt: saved.rangeTxt,
    rangeRowCheck: transpose ? saved.rangeColCheck : saved.rangeRowCheck,
    rangeColCheck: columnCheck
  })
  const data: any[][] = transpose
    ? win.JSON.parse(win.JSON.stringify(transposeChartData(saved.chartData)))
    : saved.chartData
  // 系列是内容列（标题列之后的各列），按作者的顺序排好
  const start = columnCheck.exits ? columnCheck.range[1] + 1 : 0
  const count = (data[0]?.length || 0) - start
  const positions = seriesPositions(saved.chartDataSeriesOrder, count)
  let cellData = data
  let defaultTitle: any
  if (positions) {
    const lines = data.map((line) => [
      ...(line || []).slice(0, start),
      ...positions.map((index) => line?.[start + index] ?? null)
    ])
    if (!stored.rangeRowCheck?.exits) {
      // 没有系列标题时 chartmix 按所在位置把系列叫作「系列1、系列2…」，排好后名字会跟着位置而不是原系列走。
      // 先按原顺序生成一次，取各原系列的默认名称（同设计器、导出），作为内部标题行随系列一起排好后再生成；
      // 标题行只在生成时用，x 轴标题取原顺序生成的结果，图表设置最后放回后端给出的值
      chartmix.changeChartCellData(chartId, data)
      const names = stored.chartDataCache?.label
      if (Array.isArray(names) && names.length === count) {
        defaultTitle = stored.chartDataCache.title
        lines.unshift([
          ...Array.from({ length: start }, () => null),
          ...positions.map((index) => names[index])
        ])
        stored.rangeRowCheck = win.JSON.parse('{"exits":true,"range":[0,0]}')
      }
    }
    cellData = win.JSON.parse(win.JSON.stringify(lines))
  }
  chartmix.changeChartCellData(chartId, cellData)
  if (positions) {
    // 第 i 个原系列排在第 order[i] 位：排好后的第 order[i] 项还原到第 i 项
    const order = saved.chartDataSeriesOrder
    const restore = (list: any) =>
      Array.isArray(list) && list.length === count
        ? list.map((_: any, i: number) => list[order[i]])
        : list
    const cache = stored.chartDataCache || {}
    cache.label = restore(cache.label)
    cache.series = Array.isArray(cache.series) ? cache.series.map(restore) : cache.series
    if (cache.series_tpye) {
      const types = cache.series_tpye
      cache.series_tpye = Object.fromEntries(
        Array.from({ length: count }, (_, i) => [i, types[order[i]]])
      )
    }
    if (defaultTitle !== undefined) cache.title = defaultTitle
  }
  Object.assign(stored, saved)
  return true
}

/**
 * 查看器用：图表按展开后的数据重画，并设为只读（上游 IB74GZ）。
 * 后端已把图表的数据区域（rangeArray、rangeTxt）、chartData 改成展开后的单元格，标题行列按作者的设置或展开后的数据得出、
 * 转置原样保留，但 Luckysheet 加载时按模板里缓存的系列画图（缓存的是占位符，画出空白）。这里等图表插件画完后，
 * 对每个图表按后端的 chartData、标题行列与转置重新生成系列、图例并重画，见 redrawChart；chartmix 缺少所需接口时退回 changeChartRange。
 * 只读：隐藏编辑、删除、最大化按钮与缩放手柄；图表内容上的按下事件不再冒泡到拖动处理（ECharts 自身的悬停、点击不受影响）。
 * 图表插件在 timeout 内没就绪时放弃，图表保持 Luckysheet 原来的显示
 */
const syncViewerCharts = async (timeout = 15000) => {
  const win = await getReadyWindow()
  const charts: any[] = (win.luckysheet.getAllSheets?.() || []).flatMap(
    (sheet: any) => sheet.chart || []
  )
  if (charts.length === 0) return
  // 1. 只读样式
  if (!win.document.getElementById(VIEWER_CHART_STYLE_ID)) {
    const style = win.document.createElement('style')
    style.id = VIEWER_CHART_STYLE_ID
    style.textContent = VIEWER_CHART_STYLE
    win.document.head.appendChild(style)
  }
  // 2. 等图表插件加载、各图表的容器创建完成
  const deadline = Date.now() + timeout
  const isRendered = () =>
    typeof win.chartmix?.default?.changeChartRange === 'function' &&
    charts.every((chart) => win.document.getElementById(chart.chart_id))
  while (!isRendered()) {
    if (destroyed || Date.now() > deadline) return
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  // 3. 按 chartData、标题行列与转置重新生成并重画；单个图表失败不影响其他
  for (const chart of charts) {
    const options = chart.chartOptions
    if (options?.rangeArray?.length && options.chartData) {
      try {
        if (!redrawChart(win, chart.chart_id, options)) {
          win.chartmix.default.changeChartRange(
            chart.chart_id,
            options.chartData,
            options.rangeArray,
            options.rangeTxt
          )
        }
      } catch (error) {
        console.warn(`[syncViewerCharts] 图表 ${chart.chart_id} 重画失败`, error)
      }
    }
    // 拖动由图表内容容器的 mousedown 触发：在它的子元素上截住冒泡
    win.document.getElementById(chart.chart_id)?.childNodes.forEach((child) => {
      const element = child as HTMLElement & { __ajNoDrag?: boolean }
      if (element.addEventListener && !element.__ajNoDrag) {
        element.__ajNoDrag = true
        element.addEventListener('mousedown', (event) => event.stopPropagation())
      }
    })
  }
}

/** 把 xlsx 文件转成 Luckysheet 的数据；失败时 Promise 拒绝 */
const transformExcelToLucky = async (file: File) => {
  const win = await getReadyWindow()
  if (!win.LuckyExcel) throw new Error('Excel 导入组件尚未就绪')
  // 文件内容读成 ArrayBuffer 后在 iframe 里重新构造 File，避免 JSZip 的 instanceof Blob 判断跨 realm 失败
  const buffer = await file.arrayBuffer()
  const frameFile = new win.File([buffer], file.name, { type: file.type })
  return new Promise<{ exportJson: any; luckysheetfile: any }>((resolve, reject) => {
    win.LuckyExcel.transformExcelToLucky(
      frameFile,
      (exportJson: any, luckysheetfile: any) =>
        resolve({
          exportJson: toHostRealm(win, exportJson),
          luckysheetfile: toHostRealm(win, luckysheetfile)
        }),
      (error: any) => reject(error instanceof Error ? error : new Error(String(error)))
    )
  })
}

defineExpose({
  create,
  destroy,
  getAllSheets,
  setCellValue,
  resize,
  setTitleReadonly,
  syncViewerCharts,
  transformExcelToLucky
})

onMounted(init)

/** 卸载：销毁表格并移除 iframe，iframe 里的运行时随之回收 */
onBeforeUnmount(() => {
  destroyed = true
  clearTimeout(timer)
  destroySheet()
  const iframe = iframeRef.value
  if (iframe) {
    iframe.srcdoc = ''
    iframe.remove()
  }
  if (!isReady && !frameError) {
    rejectReady(new Error('Excel 表格已销毁'))
  }
})
</script>
