<script setup lang="ts">
/**
 * Excel 设计器工作台容器（yudao-univer Workbench，资源包的 sheets-workbench 入口）：只给设计器用。
 *
 * 接口与 univer-sheet.vue 相同（快照、单元格、图表），另有字段树（setDatasets）、合同摘要（summarize，宿主侧计算）。
 * 图表同样由宿主的 ECharts 画在运行时提供的浮动容器里；每次 create 都销毁旧实例、整个工作簿重新挂载（导入 xlsx 也一样）。
 * 挂载是异步的：用序号丢弃晚到的实例（重复创建、离开页面时）。工作台样式按组件挂上、离开时释放（引用计数见 univerWorkbench.ts）。
 */
import type { AjExcelChart, UniverCellInfo } from '../../components/univer-runtime'
import type {
  UniverWorkbenchBlocked,
  UniverWorkbenchContractSummary,
  UniverWorkbenchDataset,
  UniverWorkbenchHandle,
  UniverWorkbenchRuntime
} from '../../components/univer-workbench'

import echarts from '@/plugins/echarts'

import { refreshChartOptions, toEChartsOption } from '../../components/excel-chart'
import {
  AJ_WORKBENCH_OPTIONS,
  attachUniverWorkbenchStyle,
  loadUniverWorkbench,
  summarizeContract
} from '../../components/univer-workbench'

defineOptions({ name: 'AjUniverSheetWorkbench' })

const emit = defineEmits<{
  ready: [info: { version: string }]
  error: [error: Error]
  selection: [cell: UniverCellInfo]
  'chart-click': [chartId: string]
  blocked: [info: UniverWorkbenchBlocked]
}>()

const containerRef = ref<HTMLElement>()
const loading = ref(false)
const errorMessage = ref('')

let runtime: UniverWorkbenchRuntime | null = null
let handle: UniverWorkbenchHandle | null = null
let mountElement: HTMLElement | null = null
// 进行中的挂载：再次 create、销毁时中止，已中止的挂载完成后直接销毁
let mountAbort: AbortController | null = null
let releaseStyle: (() => void) | null = null // 释放工作台样式；离开页面时调用
let unmounted = false

function fail(error: unknown) {
  const failure = error instanceof Error ? error : new Error(String(error))
  errorMessage.value = failure.message
  emit('error', failure)
  return failure
}

/** 在图表容器里用 ECharts 画图（同 univer-sheet.vue，设计器里点击图表选中） */
function renderChart(element: HTMLElement, chart: AjExcelChart, context: { chartId: string }) {
  const instance = echarts.init(element)
  const draw = (next: AjExcelChart) => {
    try {
      instance.setOption(toEChartsOption(refreshChartOptions(next.chartOptions ?? {})), true)
    } catch (error) {
      console.warn(`[AjUniverSheetWorkbench] 图表 ${context.chartId} 绘制失败`, error)
    }
  }
  draw(chart)
  const observer = new ResizeObserver(() => instance.resize())
  observer.observe(element)
  const onClick = () => emit('chart-click', context.chartId)
  element.addEventListener('click', onClick)
  return {
    update: draw,
    dispose: () => {
      observer.disconnect()
      element.removeEventListener('click', onClick)
      instance.dispose()
    }
  }
}

function destroy() {
  mountAbort?.abort()
  mountAbort = null
  const current = handle
  handle = null
  if (current) {
    try {
      current.dispose()
    } catch (error) {
      console.warn('[AjUniverSheetWorkbench] 销毁工作台失败', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/**
 * 创建工作台（整个工作簿挂载）
 *
 * @param snapshot 工作簿快照；为空时新建空工作簿
 * @param datasets 左栏字段树
 */
async function create(snapshot: Record<string, any> | null, datasets: UniverWorkbenchDataset[]) {
  destroy()
  const signal = (mountAbort = new AbortController()).signal
  loading.value = true
  errorMessage.value = ''
  try {
    // 样式按组件挂一次：并发创建时多挂的、离开后才挂上的立即释放
    if (!releaseStyle) {
      const release = await attachUniverWorkbenchStyle()
      if (unmounted || releaseStyle) {
        release()
      } else {
        releaseStyle = release
      }
    }
    const loaded = await loadUniverWorkbench()
    if (signal.aborted || !containerRef.value) {
      return
    }
    runtime = loaded.runtime
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    mountElement = element
    let created: UniverWorkbenchHandle
    try {
      created = await runtime.mountWorkbench(element, snapshot, {
        // AJ 合同由宿主传入（见 univerWorkbench.ts）
        ...AJ_WORKBENCH_OPTIONS,
        datasets,
        renderChart,
        onSelection: (cell) => emit('selection', cell),
        onBlocked: (info) => emit('blocked', info)
      })
    } catch (error) {
      element.remove()
      if (mountElement === element) {
        mountElement = null
      }
      throw error
    }
    if (signal.aborted) {
      created.dispose()
      element.remove()
      return
    }
    handle = created
    emit('ready', { version: loaded.manifest.version })
  } catch (error) {
    if (!signal.aborted) {
      throw fail(error)
    }
  } finally {
    if (!signal.aborted) {
      loading.value = false
    }
  }
}

function requireHandle() {
  if (!handle) {
    throw new Error('Excel 工作台尚未就绪')
  }
  return handle
}

const getSnapshot = () => requireHandle().save()

async function endEditing() {
  await handle?.endEditing()
}

const setDatasets = (datasets: UniverWorkbenchDataset[]) => handle?.setDatasets(datasets)

/** 快照的合同摘要（宿主侧计算）；不传快照时取当前工作簿 */
const summarize = (snapshot?: Record<string, any>): UniverWorkbenchContractSummary =>
  summarizeContract(snapshot ?? requireHandle().save())

const getBlocked = () => handle?.getBlocked() ?? []

const getActiveCell = () => handle?.getActiveCell() ?? null

const setCellValue = (row: number, column: number, value: any) =>
  requireHandle().setCellValue(row, column, value)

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

const getHandle = () => handle

/** 右侧属性面板（Univer 侧栏）是否显示；未挂载时为 false */
const isInspectorOpen = () => handle?.isInspectorOpen() ?? false

const setInspectorOpen = (open: boolean) => handle?.setInspectorOpen(open)

/** 离开页面：销毁实例、释放工作台样式；还在进行的挂载完成后直接销毁、释放 */
onBeforeUnmount(() => {
  unmounted = true
  destroy()
  releaseStyle?.()
  releaseStyle = null
})

defineExpose({
  create,
  destroy,
  getSnapshot,
  endEditing,
  setDatasets,
  summarize,
  getBlocked,
  getActiveCell,
  setCellValue,
  getSelectionRange,
  getRangeValues,
  listCharts,
  addChart,
  updateChart,
  removeChart,
  getHandle,
  isInspectorOpen,
  setInspectorOpen
})
</script>

<template>
  <div v-loading="loading" class="relative wh-full">
    <div ref="containerRef" class="aj-univer-sheet-workbench wh-full"></div>
    <el-alert
      v-if="errorMessage"
      class="absolute left-16px right-16px top-16px z-10 !w-auto"
      type="error"
      show-icon
      :closable="false"
      :title="errorMessage"
    >
      <slot name="error"></slot>
    </el-alert>
  </div>
</template>
