<!--
 * Excel 报表设计器（yudao-univer Workbench）：表格、左栏字段树与绑定项、右侧单元格属性由资源包的 sheets-workbench 入口提供，
 * 本页面是 AJ 宿主：顶部工具栏（返回、预览、保存、查看设置、导入 xlsx、插入图表、数据集管理）、图表设置、保存合同。
 * 保存的内容与原设计器相同：Univer 工作簿快照（custom.ajFormat、单元格 custom 的 expand / group / hideIf / auto、AjExcelChart 图表），
 * 原设计器、后台预览、匿名分享都能打开。没有配置工作台地址时用原设计器（designer/index.vue）。
 * 预览、导出（xlsx、pdf、docx）都在查看器里由服务端按库里保存的内容展开数据集后生成；浏览器不取数、不展开数据集。
 * 导入 xlsx 见 xlsx-import-form.vue：服务端或浏览器处理（资源包开放时），解析成功即替换整个工作簿；导入与保存互斥。
 * Excel 报表保存时按报表编码新增或更新，带版本号做乐观锁，另带详情返回的 reportId（防报表删除后同编码重建被旧设计器覆盖，同 Word、PDF 报表）。
 !-->
<script lang="ts" setup>
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { AjDocumentDesignReqVO, AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { AjExcelChart } from '../../components/univer-runtime'
import type {
  UniverWorkbenchBlocked,
  UniverWorkbenchContractSummary,
  UniverWorkbenchDataset
} from '../../components/univer-workbench'
import type { AjExcelViewConfig } from '../../components/view-config'

import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { designDocument, getDocumentDesign } from '@/api/report/ajreport/document'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'
import { getReportPagePath } from '@/views/report/ajreport/utils'

import {
  createChartOptions,
  newChartId,
  rangeText,
  refreshChartOptions
} from '../../components/excel-chart'
import UniverSheetWorkbench from './univer-sheet-workbench.vue'
import XlsxImportForm from './xlsx-import-form.vue'
import { blankChartData, readSeriesChartData } from '../../components/xlsx-native'
import { checkContract } from '../../components/univer-workbench'
import {
  getViewConfig,
  listSheets,
  parseSnapshot,
  setViewConfig
} from '../../components/view-config'

const ViewConfigDialog = defineAsyncComponent(() => import('./view-config-dialog.vue'))
const ChartPanel = defineAsyncComponent(() => import('./chart-panel.vue'))

defineOptions({ name: 'AjExcelWorkbenchDesigner' })

const route = useRoute()
const router = useRouter()
const message = useMessage()

const hasDesignPermission = checkPermi([AJ_PERMISSION.DOCUMENT.design])
const reportCode = route.query.reportCode as string | undefined

const frameRef = ref<InstanceType<typeof UniverSheetWorkbench>>()
const importRef = ref<InstanceType<typeof XlsxImportForm>>()
const ready = ref(false) // 工作台已挂载：之前不允许保存、导入，避免保存空工作簿覆盖
const runtimeVersion = ref('')
const saving = ref(false)
const importing = ref(false) // 导入进行中：解析、挂载（见 XlsxImportForm）
/** 保存或导入进行中：不能切换到经典设计器（整页跳转会丢下进行中的保存、导入） */
const busy = computed(() => saving.value || importing.value)
const reportName = ref('') // 报表管理里的报表名称，显示在工具栏
// 当前选中的图表（点击表格里的图表选中）；没有选中时不显示图表设置
const currentChart = ref<AjExcelChart | null>(null)
// 报表版本号：取自详情（还没有保存过内容时也有，可能是 0，0 是合法值），改基本信息和保存设计共用；保存必须带回做乐观锁，保存成功后更新为返回的新版本号；冲突时后端拒绝、不更新
let excelVersion: number | null = null
// 详情返回的报表编号：保存时带回，报表删除后同编码重建时后端拒绝旧页面的保存；加载失败时为空，不允许保存
let reportId: number | null = null

const dataSetOptions = ref<AjDataSetRespVO[]>([]) // 可选的数据集（仅开启的）
const dataSetVisible = ref(false)
const dataSetSelection = ref<AjDataSetRespVO[]>([])
/** 已加入的数据集；unavailable 表示已登记但不在可选列表（已停用或不可选），只保留绑定 */
type BoundDataSet = AjDataSetCodeRespVO & { unavailable?: boolean }
const dataSet = ref<BoundDataSet[]>([])
// 还没加入的可选数据集（computed：引用稳定，表格的勾选不会因为重新渲染被清空）
const addableDataSets = computed(() =>
  dataSetOptions.value.filter((item) => !dataSet.value.some((added) => added.code === item.code))
)
let savedSetParam: Record<string, any> = {} // 库里保存的查询参数：不可选的数据集保存时原样带回
// 查看设置：打开时从工作簿快照的 custom 取出，保存时写回；没有设置时不写，同旧报表
const viewConfig = ref<AjExcelViewConfig>({})
const viewConfigVisible = ref(false)
const viewConfigLoaded = ref(false) // 首次打开时才渲染（加载）弹窗组件，之后关闭时保留
const sheets = ref<{ id: string; name: string }[]>([]) // 打开查看设置时工作台里的工作表，展示分页选择用

/** 开发环境的调试信息（只读）：最近一次的保存请求体、合同摘要、被拦截的组件命令 */
const debug = reactive<{
  lastPayload: AjDocumentDesignReqVO | null
  lastSummary: UniverWorkbenchContractSummary | null
  blocked: UniverWorkbenchBlocked[]
}>({ lastPayload: null, lastSummary: null, blocked: [] })
if (import.meta.env.DEV) {
  ;(window as any).__ajExcelWorkbench = { debug, frame: frameRef }
}

/** 字段树：已加入的数据集 → 工作台左栏（键为「数据集编码.字段」，不带示例值） */
const toWorkbenchDatasets = (): UniverWorkbenchDataset[] =>
  dataSet.value.map((item) => ({
    code: item.code,
    name: item.name,
    fields: item.sampleFields ?? [],
    unavailable: item.unavailable
  }))

watch(dataSet, () => frameRef.value?.setDatasets(toWorkbenchDatasets()), { deep: true })

/** 工作台挂载完成：之后才允许保存、导入 */
function onReady(info: { version: string }) {
  ready.value = true
  runtimeVersion.value = info.version
  // 挂载期间（含导入后重挂载）数据集有增删时，watch 推给的是旧实例或空句柄：就绪后按最新的数据集再推一次
  frameRef.value?.setDatasets(toWorkbenchDatasets())
}

/**
 * 图表设置与属性面板二选一：打开图表设置时收起工作台的属性面板（记下原来是否显示），关闭图表设置后按原状恢复。
 * 图表之间切换不变；重新挂载（导入）时不恢复，新实例默认显示属性面板
 */
let inspectorBeforeChart: boolean | null = null
watch(
  () => currentChart.value !== null,
  (open) => {
    if (open) {
      inspectorBeforeChart = frameRef.value?.isInspectorOpen() ?? false
      frameRef.value?.setInspectorOpen(false)
    } else if (inspectorBeforeChart !== null) {
      if (inspectorBeforeChart && ready.value) {
        frameRef.value?.setInspectorOpen(true)
      }
      inspectorBeforeChart = null
    }
  }
)

/** 工作台拦截了组件里不支持的命令：记入调试信息并提示原因 */
function onBlocked(info: UniverWorkbenchBlocked) {
  debug.blocked.push(info)
  message.warning(info.reason)
}

/** 改用经典设计器（同一路由，带 designer=classic，整页打开以免两个表格组件同时在页面里）；保存、导入进行中不切换，同按钮 */
function openClassic() {
  if (busy.value) {
    return
  }
  const href = router.resolve({
    path: route.path,
    query: { ...route.query, designer: 'classic' }
  }).href
  window.location.assign(href)
}

/** 返回：有上一页时后退，否则回到数据报表列表 */
function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/report/aj/document')
  }
}

/** 创建工作台（导入 xlsx 后同样）：整个工作簿重新挂载，取消图表的选中；返回是否创建成功 */
async function createSheet(snapshot: Record<string, any> | null) {
  inspectorBeforeChart = null
  currentChart.value = null
  ready.value = false
  try {
    await frameRef.value!.create(snapshot, toWorkbenchDatasets())
    return true
  } catch (error) {
    // 加载失败时 UniverSheetWorkbench 已在组件内给出提示
    console.error(error)
    return false
  }
}

/** 加载已保存的设计：先取数据集（字段树随工作台一起挂载），再创建工作台 */
async function design() {
  if (!reportCode) {
    message.error('缺少报表编码 reportCode')
    return
  }
  let data: AjDocumentDesignRespVO | null
  try {
    data = await getDocumentDesign(reportCode)
  } catch {
    // 请求失败时宿主已提示；不创建空表格，避免误保存覆盖
    return
  }
  // 接口按库里报表的类型返回内容：不是 Excel 报表时不能当工作簿打开
  if (!data?.reportId || data.reportType !== AJ_REPORT_TYPE.EXCEL) {
    message.error('报表不存在或不是 Excel 报表')
    return
  }
  reportId = data.reportId
  excelVersion = data.version ?? null
  reportName.value = data.reportName ?? ''
  // 还没有保存过内容时为空，工作台新建一个空工作簿
  let snapshot: Record<string, any> | null
  try {
    snapshot = parseSnapshot(data.content)
  } catch {
    // 内容不是工作簿快照：不创建表格，避免误保存覆盖
    message.error('报表内容格式不正确，无法加载')
    return
  }
  viewConfig.value = getViewConfig(snapshot) ?? {}
  savedSetParam = parseSetParam(data.setParam)
  for (const code of data.setCodes ?? []) {
    // 可选（开启）的数据集加载字段与参数；不在可选列表或加载失败的，保留绑定、标为不可选，不加载字段
    const available = dataSetOptions.value.some((option) => option.code === code)
    if (!available || !(await addDataSet(code))) {
      addUnavailableDataSet(code)
    }
  }
  await createSheet(snapshot)
}

/** 解析库里保存的查询参数；不是 JSON 对象时按空处理 */
function parseSetParam(setParam?: string) {
  try {
    const value = setParam ? JSON.parse(setParam) : {}
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

/** 加入已登记但不可选的数据集：只有编码，不能拖入新字段；保存时连同保存的查询参数原样带回 */
function addUnavailableDataSet(code: string) {
  if (dataSet.value.some((item) => item.code === code)) {
    return
  }
  dataSet.value.push({ code, name: code, type: '', unavailable: true })
}

/**
 * 导入 xlsx：按解析出的工作簿快照（服务端或浏览器处理，不落库）整个工作簿重新挂载（所有工作表、图片）；
 * 用户点保存才写库。查看设置、已加入的数据集保持不变。正在保存、工作台未就绪时不替换；
 * 导入的工作簿挂载失败时恢复导入前的内容（含未保存的修改）
 */
async function applyImport(snapshot: Record<string, any>): Promise<boolean> {
  if (saving.value || !ready.value) {
    message.warning('正在保存或表格还没就绪，请稍后再导入')
    return false
  }
  let previous: Record<string, any> | null = null
  try {
    await frameRef.value!.endEditing()
    previous = frameRef.value!.getSnapshot()
  } catch {
    previous = null
  }
  if (await createSheet(snapshot)) {
    return true
  }
  if (previous && (await createSheet(previous))) {
    message.error('导入的工作簿没能显示出来，已恢复导入前的内容')
  }
  return false
}

/** 加载可选的数据集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/**
 * 保存：提交工作簿快照，连同数据集编码、参数默认值、报表编号和版本号（同原设计器）。
 * 工作台未就绪、导入进行中（解析、挂载）不保存，同按钮；保存前检查 AJ 合同（checkContract），有问题时不保存
 */
async function save() {
  if (saving.value || importing.value || !ready.value) {
    return
  }
  if (!reportCode || !reportId || excelVersion == null) {
    message.error('表格没有加载成功，不能保存')
    return
  }
  saving.value = true
  try {
    let payload: AjDocumentDesignReqVO
    try {
      // 先提交正在编辑的单元格，再按表格当前的内容刷新图表数据后取快照
      await frameRef.value!.endEditing()
      syncChartData()
      const snapshot = frameRef.value!.getSnapshot()
      const summary = frameRef.value!.summarize(snapshot)
      debug.lastSummary = summary
      const broken = checkContract(summary)[0]
      if (broken) {
        message.error(`${broken}，没有保存`)
        return
      }
      // 合并的动态单元格后端只支持纵向扩展、不分组：不允许保存
      const unsupported = findMergedLayoutCell(snapshot)
      if (unsupported) {
        message.warning(
          `${unsupported} 是合并的动态单元格，只支持纵向扩展、不分组，请改为纵向、关闭分组或取消合并后再保存`
        )
        return
      }
      setViewConfig(snapshot, viewConfig.value)
      const setParams: Record<string, Record<string, any>> = {}
      for (const item of dataSet.value) {
        if (item.unavailable) {
          // 不可选的数据集：保存的查询参数原样带回
          if (savedSetParam[item.code] !== undefined) {
            setParams[item.code] = savedSetParam[item.code]
          }
        } else if (item.dataSetParams?.length) {
          // 查看设置里填了默认值的参数用默认值，其余同旧报表用数据集的示例值
          setParams[item.code] = Object.fromEntries(
            item.dataSetParams.map((param) => [
              param.name,
              viewConfig.value.params?.[item.code]?.[param.name]?.defaultValue ?? param.sampleValue
            ])
          )
        }
      }
      payload = {
        reportId,
        reportCode,
        setCodes: dataSet.value.map((item) => item.code),
        setParam: JSON.stringify(setParams),
        content: JSON.stringify(snapshot),
        version: excelVersion
      }
    } catch (error) {
      // 工作台未就绪等本地错误
      if (error instanceof Error) {
        message.error(error.message)
      }
      return
    }
    debug.lastPayload = payload
    // 版本号或报表编号不一致（别人已保存，或报表已删除重建）时后端返回冲突提示，不覆盖、不更新本地版本号
    excelVersion = await designDocument(payload)
    message.success('保存成功')
  } finally {
    saving.value = false
  }
}

/** 找出设置了横向扩展或分组的合并动态单元格（同原设计器） */
function findMergedLayoutCell(snapshot: Record<string, any>): string | undefined {
  for (const sheetId of snapshot.sheetOrder ?? []) {
    const sheet = snapshot.sheets?.[sheetId]
    for (const merge of sheet?.mergeData ?? []) {
      for (const r of Object.keys(sheet.cellData ?? {})) {
        if (Number(r) < merge.startRow || Number(r) > merge.endRow) {
          continue
        }
        for (const c of Object.keys(sheet.cellData[r] ?? {})) {
          if (Number(c) < merge.startColumn || Number(c) > merge.endColumn) {
            continue
          }
          const cell = sheet.cellData[r][c]
          if (!cell || !String(cell.v ?? '').includes('#{')) {
            continue
          }
          if (cell.custom?.expand === 'h' || cell.custom?.group == '1') {
            return `工作表「${sheet.name}」的 ${rangeText({ row: [Number(r), Number(r)], column: [Number(c), Number(c)] })}`
          }
        }
      }
    }
  }
  return undefined
}

// ========== 图表（同原设计器：AjExcelChart 浮动图表，设置结构不变） ==========

/** 数据区域各单元格的值与显示文本，作为图表的 chartData */
const readChartData = (sheetId: string, range: { row: number[]; column: number[] }) =>
  frameRef.value!.getRangeValues(sheetId, {
    row: [range.row[0], range.row[1]],
    column: [range.column[0], range.column[1]]
  })

/** 插入图表：以当前选区为数据区域，默认折线图，放在选区右侧 */
function insertChart() {
  const selection = frameRef.value?.getSelectionRange()
  if (!selection) {
    message.warning('请先在表格里选中图表的数据区域')
    return
  }
  const id = newChartId()
  const range = { row: selection.row, column: selection.column }
  const chart: AjExcelChart = {
    chart_id: id,
    sheetIndex: selection.sheetId,
    needRangeShow: false,
    chartOptions: createChartOptions(
      id,
      'echarts|line|default',
      readChartData(selection.sheetId, range),
      [range],
      rangeText(range)
    )
  }
  // 位置：数据区域右边隔一列，按默认列宽行高估算；之后可以在表格里拖动、缩放
  const box = {
    left: (selection.column[1] + 2) * 74,
    top: Math.max(selection.row[0], 1) * 20,
    width: 400,
    height: 250
  }
  if (!frameRef.value!.addChart(chart, box)) {
    message.error('插入图表失败')
    return
  }
  currentChart.value = chart
}

/** 点击表格里的图表：右侧显示它的设置 */
function selectChart(chartId: string) {
  const found = frameRef.value?.listCharts().find((item) => item.id === chartId)
  if (!found) {
    return
  }
  currentChart.value = found.chart
}

/** 图表设置有修改：写回表格里的图表 */
function updateCurrentChart(chartOptions: Record<string, any>) {
  if (!currentChart.value) {
    return
  }
  const chart = { ...currentChart.value, chartOptions }
  if (frameRef.value?.updateChart(chart.chart_id, chart)) {
    currentChart.value = chart
  }
}

/** 把当前选区设为当前图表的数据区域，标题行列重新识别 */
function useSelectionAsChartRange() {
  const selection = frameRef.value?.getSelectionRange()
  if (!currentChart.value || !selection) {
    message.warning('请先在表格里选中数据区域')
    return
  }
  // 图表的数据区域只能在图表所在的工作表里（同原设计器）：选区在别的工作表时拒绝，图表不变
  const chartId = currentChart.value.chart_id
  const chartSheetId = frameRef.value?.listCharts().find((item) => item.id === chartId)?.sheetId
  if (chartSheetId !== selection.sheetId) {
    message.warning(
      '图表的数据区域只能选图表所在工作表里的单元格，请切回图表所在的工作表选好区域后再点「取当前选区」'
    )
    return
  }
  // 导入的显式系列（seriesRefs）随之换成这块数据区域
  const range = { row: selection.row, column: selection.column }
  updateCurrentChart(
    refreshChartOptions(
      {
        ...currentChart.value.chartOptions,
        chartData: readChartData(selection.sheetId, range),
        rangeArray: [range],
        rangeTxt: rangeText(range),
        seriesRefs: undefined
      },
      true
    )
  )
}

/** 删除当前选中的图表 */
function removeCurrentChart() {
  if (!currentChart.value) {
    return
  }
  frameRef.value?.removeChart(currentChart.value.chart_id)
  currentChart.value = null
}

/**
 * 各图表的 chartData 按数据区域当前的单元格内容刷新（保存前调用）；
 * 显式系列（导入的跨工作表图表，见 xlsxNative.ts 的 seriesRefs）按引用从当前工作簿取，引用失效时提示并清空数据点（保留系列名），不保存旧的数据
 */
function syncChartData() {
  let snapshot: Record<string, any> | null = null
  for (const item of frameRef.value?.listCharts() ?? []) {
    const options = item.chart.chartOptions
    const range = options?.rangeArray?.[0]
    let chartData: any[][]
    if (options?.seriesRefs) {
      snapshot ??= frameRef.value!.getSnapshot()
      const data = readSeriesChartData(snapshot, options.seriesRefs)
      if (typeof data === 'string') {
        message.warning(`有图表的系列引用失效（${data}），已清空图表数据，请重新选择数据区域`)
        chartData = blankChartData(options.chartData ?? [])
      } else {
        chartData = data
      }
    } else if (range?.row && range?.column) {
      chartData = readChartData(item.sheetId, range)
    } else {
      continue
    }
    if (JSON.stringify(chartData) === JSON.stringify(item.chart.chartOptions.chartData)) {
      continue
    }
    const chart = {
      ...item.chart,
      chartOptions: refreshChartOptions({ ...item.chart.chartOptions, chartData })
    }
    frameRef.value!.updateChart(item.id, chart)
    if (currentChart.value?.chart_id === item.id) {
      currentChart.value = chart
    }
  }
}

/** 预览：新窗口打开查看器（服务端按库里保存的内容展开数据集，未保存的修改不在预览里） */
function preview() {
  const routeUrl = router.resolve({
    path: getReportPagePath(AJ_REPORT_TYPE.EXCEL, 'viewer'),
    query: { reportCode }
  })
  openWindow(routeUrl.href)
}

/** 加入弹窗里勾选的数据集 */
async function addSelectedDataSets() {
  for (const item of dataSetSelection.value) {
    await addDataSet(item.code)
  }
  dataSetSelection.value = []
}

/** 按数据集编码取字段与参数并加入；已加入的不重复加 */
async function addDataSet(setCode: string) {
  let data: AjDataSetCodeRespVO | null
  try {
    data = await getDataSetByCode(setCode)
  } catch {
    return false
  }
  if (!data) {
    return false
  }
  if (dataSet.value.some((item) => item.code === data.code)) {
    return true
  }
  dataSet.value.push(data)
  return true
}

/** 移除已加入的数据集 */
function removeDataSet(target: BoundDataSet) {
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

/** 打开查看设置：按工作台当前的工作表（含导入、新增、改名后未保存的）填充展示分页的工作表选项 */
function openViewConfig() {
  try {
    sheets.value = ready.value ? listSheets(frameRef.value?.getSnapshot()) : []
  } catch {
    // 工作台未就绪：工作表选项为空，展示分页默认第一个可见的工作表
    sheets.value = []
  }
  viewConfigLoaded.value = true
  viewConfigVisible.value = true
}

/** 初始化 */
onMounted(async () => {
  if (!hasDesignPermission) {
    return
  }
  await loadDataSetOptions()
  await design()
})
</script>

<template>
  <div
    class="box-border h-100vh w-full flex flex-col overflow-hidden border border-[#d7dde4] border-solid bg-white"
  >
    <!-- 顶部：AJ 宿主工具栏 -->
    <div
      class="aj-excel-workbench__toolbar box-border h-40px flex flex-[0_0_40px] items-center border-b border-b-[#e8eaec] border-b-solid px-6px"
    >
      <el-tooltip effect="dark" content="返回" placement="bottom-start">
        <el-button link @click="goBack">
          <Icon icon="ep:back" />
        </el-button>
      </el-tooltip>
      <el-tooltip effect="dark" content="预览" placement="bottom-start">
        <el-button link @click="preview">
          <Icon icon="ep:view" />
        </el-button>
      </el-tooltip>
      <el-tooltip effect="dark" content="保存" placement="bottom-start">
        <el-button link :loading="saving" :disabled="!ready || importing" @click="save">
          <Icon icon="ep:document-checked" />
        </el-button>
      </el-tooltip>
      <el-tooltip effect="dark" content="查看设置" placement="bottom-start">
        <el-button link @click="openViewConfig">
          <Icon icon="ep:setting" />
        </el-button>
      </el-tooltip>
      <el-tooltip
        effect="dark"
        content="导入xlsx：导入会替换整个工作簿，保存才写库"
        placement="bottom-start"
      >
        <el-button
          link
          :loading="importing"
          :disabled="!ready || saving"
          @click="importRef?.open()"
        >
          <Icon icon="ep:upload" />
        </el-button>
      </el-tooltip>
      <el-tooltip effect="dark" content="插入图表（先选中数据区域）" placement="bottom-start">
        <el-button link :disabled="!ready" @click="insertChart">
          <Icon icon="ep:histogram" />
        </el-button>
      </el-tooltip>
      <el-tooltip effect="dark" content="数据集管理" placement="bottom-start">
        <el-button link @click="dataSetVisible = true">
          <Icon icon="ep:coin" />
          <span class="ml-2px text-13px">数据集（{{ dataSet.length }}）</span>
        </el-button>
      </el-tooltip>
      <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">{{ reportName }}</span>
      <span class="flex-auto"></span>
      <span v-if="runtimeVersion" class="mr-8px text-12px text-[#909399]">
        工作台 {{ runtimeVersion }}
      </span>
      <el-button link class="!text-13px" :disabled="busy" @click="openClassic"
        >经典设计器</el-button
      >
    </div>

    <el-result
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有 Excel 报表的设计权限（${AJ_PERMISSION.DOCUMENT.design}），请联系管理员`"
    />
    <!-- 工作台：左栏字段可拖进单元格（落点由工作台写入） -->
    <div v-else class="min-h-0 flex flex-auto" @dragover.prevent>
      <div class="relative min-w-0 flex-auto">
        <UniverSheetWorkbench
          ref="frameRef"
          @ready="onReady"
          @chart-click="selectChart"
          @blocked="onBlocked"
        >
          <template #error>
            <el-button size="small" class="mt-6px" :disabled="busy" @click="openClassic">
              改用经典设计器
            </el-button>
          </template>
        </UniverSheetWorkbench>
      </div>

      <!--
        图表设置：点击表格里的图表后显示在工作台右侧（与表格并排，不叠在上面，不设层级，不挡全局弹窗）；
        显示时收起工作台的属性面板，关闭后恢复（见 watch currentChart）
      -->
      <div
        v-if="currentChart"
        class="aj-excel-workbench__chart box-border flex-[0_0_320px] overflow-y-auto border-l border-l-[#e8eaec] border-l-solid bg-white p-16px text-14px"
      >
        <div class="mb-8px flex items-center justify-between">
          <span class="font-bold">图表设置</span>
          <el-button link @click="currentChart = null">
            <Icon icon="ep:close" />
          </el-button>
        </div>
        <ChartPanel
          :options="currentChart.chartOptions"
          @change="updateCurrentChart"
          @use-selection="useSelectionAsChartRange"
          @remove="removeCurrentChart"
        />
      </div>
    </div>

    <!-- 数据集管理：已加入的数据集（删除），可加入的数据集（勾选后确定） -->
    <el-dialog v-model="dataSetVisible" title="数据集管理" width="720px">
      <div class="mb-8px text-14px font-bold">已加入</div>
      <el-table :data="dataSet" class="w-full" max-height="30vh" empty-text="还没有加入数据集">
        <el-table-column label="数据集名称" min-width="140">
          <template #default="{ row }">
            {{ row.name }}
            <el-tag v-if="row.unavailable" type="info" size="small" class="ml-4px">
              已停用或不可选
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="code" label="数据集编码" min-width="160" show-overflow-tooltip />
        <el-table-column label="字段" min-width="80">
          <template #default="{ row }">
            {{ row.unavailable ? '-' : (row.sampleFields?.length ?? 0) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-popconfirm :title="'确定删除' + row.name + '吗？'" @confirm="removeDataSet(row)">
              <template #reference>
                <el-button link type="danger">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
      <div class="mb-8px mt-16px text-14px font-bold">可加入</div>
      <el-table
        :data="addableDataSets"
        tooltip-effect="dark"
        class="w-full"
        max-height="36vh"
        @selection-change="(rows: AjDataSetRespVO[]) => (dataSetSelection = rows)"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column label="数据集名称" width="140" prop="name" />
        <el-table-column prop="description" label="数据集描述" width="180" />
        <el-table-column prop="code" label="数据集编码" show-overflow-tooltip />
      </el-table>
      <template #footer>
        <el-button @click="dataSetVisible = false">关 闭</el-button>
        <el-button type="primary" :disabled="!dataSetSelection.length" @click="addSelectedDataSets">
          加入所选
        </el-button>
      </template>
    </el-dialog>

    <ViewConfigDialog
      v-if="viewConfigLoaded"
      v-model="viewConfigVisible"
      :config="viewConfig"
      :data-sets="dataSet.filter((item) => !item.unavailable)"
      :sheets="sheets"
      @confirm="(config: AjExcelViewConfig) => (viewConfig = config)"
    />

    <!-- 导入 xlsx：解析成功即整个工作簿重新挂载；浏览器处理用工作台入口自带的编解码 -->
    <XlsxImportForm
      ref="importRef"
      v-model:loading="importing"
      entry="sheets-workbench"
      :disabled="saving || !ready"
      :apply="applyImport"
    />
  </div>
</template>

<style scoped lang="scss">
.aj-excel-workbench__toolbar :deep(.el-button) {
  padding: 0 6px;
  font-size: 18px;
  color: #000;
}
</style>
