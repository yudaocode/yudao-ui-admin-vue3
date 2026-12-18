<script setup lang="ts">
/**
 * Excel 表格容器（Univer，上游跟进 AF.24）：设计器、后台预览、匿名分享三个入口共用。
 *
 * 表格运行时是外置的资源包，首次用到时才下载（见 document/utils/univer-runtime.ts）；本组件只通过它暴露的接口操作表格，
 * 宿主的包里没有 Univer。图表由宿主的 ECharts 画在运行时提供的浮动容器里（见 excelChart.ts）。
 * 组件卸载、重建表格时销毁 Univer 实例与各图表实例。
 * 查看（view）显示的是服务端展开数据集后的工作簿快照（公式格只带重算值，浏览器不重算）；设计器（edit）读写模板快照。
 */
import type {
  AjExcelChart,
  UniverCellInfo,
  UniverHandle,
  UniverMountOptions
} from '@/views/report/ajreport/document/utils'

import echarts from '@/plugins/echarts'
import { loadUniverRuntime } from '@/views/report/ajreport/document/utils'

import { refreshChartOptions, toEChartsOption } from './excel-chart'
import { AJ_SHEETS_CONTRACT_OPTIONS } from './univer-workbench'

defineOptions({ name: 'AjUniverSheet' })

const emit = defineEmits<{
  ready: []
  error: [error: Error]
  // 选区变化（设计器）
  selection: [cell: UniverCellInfo]
  // 外部元素拖放到单元格上（设计器的字段拖入）
  drop: [cell: { row: number; column: number; sheetId: string }]
  // 点击了图表（设计器）
  'chart-click': [chartId: string]
}>()

const containerRef = ref<HTMLElement>()
const loading = ref(false)
const errorMessage = ref('')

let handle: UniverHandle | null = null
// 当前表格挂载的节点：每次创建各用一个子节点，销毁时连同节点一起移除
let mountElement: HTMLElement | null = null
// 组件是否已卸载：卸载后才完成的创建直接销毁
let destroyed = false

/** 在组件内显示加载失败的提示并通知宿主；返回统一成 Error 的失败原因，由调用方继续抛出 */
function fail(error: unknown) {
  const failure = error instanceof Error ? error : new Error(String(error))
  errorMessage.value = failure.message
  emit('error', failure)
  return failure
}

/** 在图表容器里用 ECharts 画图；返回给运行时的句柄负责更新与销毁 */
function renderChart(
  element: HTMLElement,
  chart: AjExcelChart,
  context: { mode: 'edit' | 'view'; chartId: string }
) {
  const instance = echarts.init(element)
  const draw = (next: AjExcelChart) => {
    try {
      // 按图表设置里的单元格数据、标题行列、转置与系列顺序重新生成系列再画，不用设置里缓存的旧系列
      instance.setOption(toEChartsOption(refreshChartOptions(next.chartOptions ?? {})), true)
    } catch (error) {
      console.warn(`[AjUniverSheet] 图表 ${context.chartId} 绘制失败`, error)
    }
  }
  draw(chart)
  const observer = new ResizeObserver(() => instance.resize())
  observer.observe(element)
  const onClick = () => emit('chart-click', context.chartId)
  if (context.mode === 'edit') {
    element.addEventListener('click', onClick)
  }
  return {
    update: draw,
    dispose: () => {
      observer.disconnect()
      element.removeEventListener('click', onClick)
      instance.dispose()
    }
  }
}

/** 销毁当前表格 */
async function destroy() {
  const current = handle
  handle = null
  if (current) {
    try {
      current.dispose()
    } catch (error) {
      console.warn('[AjUniverSheet] 销毁表格失败', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/**
 * 创建表格
 *
 * @param snapshot Univer 工作簿快照；为空时新建空工作簿
 * @param options mode 为 edit（设计器）或 view（只读查看）；hideHeaders 隐藏行号列标
 */
async function create(
  snapshot: Record<string, any> | null,
  options: Pick<UniverMountOptions, 'mode' | 'hideHeaders'> = {}
) {
  await destroy()
  loading.value = true
  errorMessage.value = ''
  try {
    // 1. 加载外置运行时（首次下载，之后复用）
    const runtime = await loadUniverRuntime()
    if (destroyed || !containerRef.value) {
      return
    }
    // 2. 挂到新的子节点上创建工作簿；创建失败时移除节点
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    mountElement = element
    let created: UniverHandle
    try {
      created = await runtime.mountWorkbook(element, snapshot, {
        ...options,
        // AJ 合同由宿主传入（见 univerWorkbench.ts）
        ...AJ_SHEETS_CONTRACT_OPTIONS,
        renderChart,
        onSelection: (cell) => emit('selection', cell),
        onDrop: (cell) => emit('drop', cell)
      })
    } catch (error) {
      element.remove()
      throw error
    }
    // 3. 创建期间已离开页面：卸载时的销毁拿不到这个实例，在这里销毁
    if (destroyed) {
      created.dispose()
      element.remove()
      return
    }
    handle = created
    emit('ready')
  } catch (error) {
    throw fail(error)
  } finally {
    loading.value = false
  }
}

/** 表格尚未创建（或已销毁）时抛错 */
function requireHandle() {
  if (!handle) {
    throw new Error('Excel 表格尚未就绪')
  }
  return handle
}

/** 当前工作簿的快照（设计器保存用） */
function getSnapshot() {
  return requireHandle().save()
}

/** 提交正在编辑的单元格（同按回车）；不在编辑时什么也不做 */
async function endEditing() {
  await handle?.endEditing()
}

/** 当前选中的单元格 */
function getActiveCell() {
  return handle?.getActiveCell() ?? null
}

/** 设置单元格的值 */
function setCellValue(row: number, column: number, value: any) {
  return requireHandle().setCellValue(row, column, value)
}

/** 设置单元格的自定义属性 */
function setCellCustom(row: number, column: number, patch: Record<string, any>) {
  return requireHandle().setCellCustom(row, column, patch)
}

/** 当前选区 */
function getSelectionRange() {
  return handle?.getSelectionRange() ?? null
}

/** 读取区域内单元格的值 */
function getRangeValues(
  sheetId: string,
  range: { row: [number, number]; column: [number, number] }
) {
  return requireHandle().getRangeValues(sheetId, range)
}

/** 查询图表列表 */
function listCharts() {
  return handle?.listCharts() ?? []
}

/** 新增图表 */
function addChart(
  chart: AjExcelChart,
  box: { left: number; top: number; width: number; height: number }
) {
  return requireHandle().addChart(chart, box)
}

/** 更新图表 */
function updateChart(id: string, chart: AjExcelChart) {
  return requireHandle().updateChart(id, chart)
}

/** 删除图表 */
function removeChart(id: string) {
  return requireHandle().removeChart(id)
}

/** 卸载 */
onBeforeUnmount(() => {
  destroyed = true
  destroy()
})

defineExpose({
  create,
  destroy,
  getSnapshot,
  endEditing,
  getActiveCell,
  setCellValue,
  setCellCustom,
  getSelectionRange,
  getRangeValues,
  listCharts,
  addChart,
  updateChart,
  removeChart
})
</script>

<template>
  <div v-loading="loading" class="relative wh-full">
    <!-- 表格直接挂在宿主页面里（不再用 iframe）：运行时的样式都带 univer- 前缀，不影响宿主 -->
    <div ref="containerRef" class="aj-univer-sheet wh-full"></div>
    <el-alert
      v-if="errorMessage"
      class="absolute left-16px right-16px top-16px z-10 !w-auto"
      type="error"
      show-icon
      :closable="false"
      :title="errorMessage"
    />
  </div>
</template>
