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

<script setup lang="ts">
/**
 * Excel 表格容器（Univer，上游跟进 AF.24）：设计器、后台预览、匿名分享三个入口共用。
 *
 * 表格运行时是外置的资源包，首次用到时才下载（见 univerRuntime.ts）；本组件只通过它暴露的接口操作表格，
 * 宿主的包里没有 Univer。图表由宿主的 ECharts 画在运行时提供的浮动容器里（见 excelChart.ts）。
 * 组件卸载、重建表格时销毁 Univer 实例与各图表实例。
 */
import echarts from '@/plugins/echarts'
import { refreshChartOptions, toEChartsOption } from './excelChart'
import {
  loadUniverRuntime,
  type AjExcelChart,
  type UniverCellInfo,
  type UniverHandle,
  type UniverMountOptions
} from './univerRuntime'

defineOptions({ name: 'AjUniverSheet' })

const emit = defineEmits<{
  (e: 'ready'): void
  (e: 'error', error: Error): void
  // 选区变化（设计器）
  (e: 'selection', cell: UniverCellInfo): void
  // 外部元素拖放到单元格上（设计器的字段拖入）
  (e: 'drop', cell: { row: number; column: number; sheetId: string }): void
  // 点击了图表（设计器）
  (e: 'chart-click', chartId: string): void
}>()

const containerRef = ref<HTMLElement>()
const loading = ref(false)
const errorMessage = ref('')

let handle: UniverHandle | null = null
// 当前表格挂载的节点：每次创建各用一个子节点，前一次还没完成的创建作废时只清它自己的节点，不碰新表格
let mountElement: HTMLElement | null = null
let destroyed = false
// 创建序号：重建表格（如重新查询）时，前一次还没完成的创建作废
let sequence = 0

const fail = (error: unknown) => {
  const failure = error instanceof Error ? error : new Error(String(error))
  errorMessage.value = failure.message
  emit('error', failure)
  return failure
}

/** 在图表容器里用 ECharts 画图；返回给运行时的句柄负责更新与销毁 */
const renderChart = (
  element: HTMLElement,
  chart: AjExcelChart,
  context: { mode: 'edit' | 'view'; chartId: string }
) => {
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
  if (context.mode === 'edit') element.addEventListener('click', onClick)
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
const destroy = async () => {
  sequence++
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
const create = async (
  snapshot: Record<string, any> | null,
  options: Pick<UniverMountOptions, 'mode' | 'hideHeaders'> = {}
) => {
  await destroy()
  const current = ++sequence // TODO @AI：不要做类似的 seq 逻辑i，都清理下；
  loading.value = true
  errorMessage.value = ''
  try {
    const runtime = await loadUniverRuntime()
    if (destroyed || current !== sequence || !containerRef.value) return
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    mountElement = element
    let created: UniverHandle
    try {
      created = await runtime.mountWorkbook(element, snapshot, {
        ...options,
        renderChart,
        onSelection: (cell) => emit('selection', cell),
        onDrop: (cell) => emit('drop', cell)
      })
    } catch (error) {
      element.remove()
      throw error
    }
    if (destroyed || current !== sequence) {
      // 创建期间又重建或已离开页面：这一次作废
      created.dispose()
      element.remove()
      return
    }
    handle = created
    emit('ready')
  } catch (error) {
    throw fail(error)
  } finally {
    if (current === sequence) loading.value = false
  }
}

const requireHandle = () => {
  if (!handle) throw new Error('Excel 表格尚未就绪')
  return handle
}

/** 当前工作簿的快照（设计器保存用） */
const getSnapshot = () => requireHandle().save()

/** 提交正在编辑的单元格（同按回车）；不在编辑时什么也不做 */
const endEditing = async () => {
  await handle?.endEditing()
}

const getActiveCell = () => handle?.getActiveCell() ?? null
const setCellValue = (row: number, column: number, value: any) =>
  requireHandle().setCellValue(row, column, value)
const setCellCustom = (row: number, column: number, patch: Record<string, any>) =>
  requireHandle().setCellCustom(row, column, patch)
const getSelectionRange = () => handle?.getSelectionRange() ?? null
const getRangeValues = (
  sheetId: string,
  range: { row: [number, number]; column: [number, number] }
) => requireHandle().getRangeValues(sheetId, range)
const listCharts = () => handle?.listCharts() ?? []
const addChart = (
  chart: AjExcelChart,
  box: { left: number; top: number; width: number; height: number }
) => requireHandle().addChart(chart, box)
const updateChart = (id: string, chart: AjExcelChart) => requireHandle().updateChart(id, chart)
const removeChart = (id: string) => requireHandle().removeChart(id)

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

onBeforeUnmount(() => {
  destroyed = true
  destroy()
})
</script>
