<!-- Excel 报表设计器（移植自 AJ-Report excelreport/designer） -->
<!--
 * @Author: lide1202@hotmail.com
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   lide1202@hotmail.com
 * @Last Modified time: 2021-3-13 11:04:24
 *
 * 表格引擎是 Univer（上游跟进 AF.24，原为 Luckysheet），本页面只通过 UniverSheet 暴露的方法操作表格；
 * 报表内容是 Univer 工作簿快照，单元格的扩展属性在单元格 custom 里，查看设置在工作簿 custom 里。
 * 默认用通用资源包 sheets-workbench 入口的 yudao-univer 工作台（workbench-designer.vue）；地址带 designer=classic 时用本页面
 * （经典设计器，同一资源包的经典入口），两者保存的内容相同。
 * 预览、导出（xlsx、pdf、docx）都在查看器里由服务端按库里保存的内容展开数据集后生成；浏览器不取数、不展开数据集。
 * 导入 xlsx 见 xlsx-import-form.vue：服务端或浏览器处理（资源包开放时），解析成功即替换整个工作簿；导入与保存互斥。
 * Excel 报表保存时按报表编码新增或更新，带版本号做乐观锁，另带详情返回的 reportId（防报表删除后同编码重建被旧设计器覆盖，同 Word、PDF 报表）。
 !-->
<script lang="ts" setup>
// 不能叫 draggable：unplugin-vue-components 会把它解析成宿主 src/components/Draggable，覆盖这里的导入
// 用 vue-draggable-plus 的 ESM 组件：vuedraggable 的 UMD 包加载时会调用 Function()，触发 CSP 的 eval 拦截
import type { SortableEvent } from 'vue-draggable-plus'
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { AjDocumentDesignReqVO, AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { AjExcelChart, UniverCellInfo } from '../components/univer-runtime'
import type { AjExcelViewConfig } from '../components/view-config'

import { VueDraggable as AjFieldDraggable } from 'vue-draggable-plus'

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
} from '../components/excel-chart'
import { UniverSheet } from '../components'
import XlsxImportForm from './modules/xlsx-import-form.vue'
import { blankChartData, readSeriesChartData } from '../components/xlsx-native'
import { getViewConfig, listSheets, parseSnapshot, setViewConfig } from '../components/view-config'

const ViewConfigDialog = defineAsyncComponent(() => import('./modules/view-config-dialog.vue'))
const ChartPanel = defineAsyncComponent(() => import('./modules/chart-panel.vue'))
const WorkbenchDesigner = defineAsyncComponent(() => import('./modules/workbench-designer.vue'))

defineOptions({ name: 'AjExcelDesigner' })

const route = useRoute()
const router = useRouter()
const message = useMessage()

/** 用哪个设计器（打开时决定，切换时整页重新打开）：地址带 designer=classic 时用经典设计器，否则用工作台 */
const designerMode: 'workbench' | 'classic' =
  route.query.designer === 'classic' ? 'classic' : 'workbench'

const hasDesignPermission = checkPermi([AJ_PERMISSION.DOCUMENT.design])
const reportCode = route.query.reportCode as string | undefined

const frameRef = ref<InstanceType<typeof UniverSheet>>()
const importRef = ref<InstanceType<typeof XlsxImportForm>>()
const ready = ref(false) // 表格已按详情（或导入）创建成功：之前不允许保存、导入，避免详情返回后覆盖导入或保存空工作簿
const saving = ref(false)
const importing = ref(false)
const reportName = ref('') // 报表管理里的报表名称，显示在工具栏
const activeTab = ref('first') // 右侧面板当前的页签：first 单元格、chart 图表
// 当前选中的图表（点击表格里的图表选中）；没有选中时不显示图表页签
const currentChart = ref<AjExcelChart | null>(null)
// 报表版本号：取自详情（还没有保存过内容时也有，可能是 0，0 是合法值），改基本信息和保存设计共用；保存必须带回做乐观锁，保存成功后更新为返回的新版本号
let excelVersion: number | null = null
// 详情返回的报表编号：保存时带回，报表删除后同编码重建时后端拒绝旧页面的保存；加载失败时为空，不允许保存
let reportId: number | null = null

const dataSetOptions = ref<AjDataSetRespVO[]>([]) // 可选的数据集（仅开启的）
const dataSetVisible = ref(false)
const dataSetSelection = ref<AjDataSetRespVO[]>([])
/** 已加入的数据集；unavailable 表示已登记但不在可选列表（已停用或不可选），只保留绑定，不加载字段与参数 */
type BoundDataSet = AjDataSetCodeRespVO & { sampleFields: string[]; unavailable?: boolean }
const dataSet = ref<BoundDataSet[]>([]) // 已加入的数据集，含字段与参数
let savedSetParam: Record<string, any> = {} // 库里保存的查询参数：不可选的数据集保存时原样带回
const activeNames = ref<string[]>([])
// 查看设置：打开时从工作簿快照的 custom 取出，保存时写回；没有设置时不写，同旧报表
const viewConfig = ref<AjExcelViewConfig>({})
const viewConfigVisible = ref(false)
const viewConfigLoaded = ref(false) // 首次打开时才渲染（加载）弹窗组件，之后关闭时保留
const sheets = ref<{ id: string; name: string }[]>([]) // 打开查看设置时表格里的工作表，展示分页选择用
// 当前正在拖拽的字段占位符，如 #{数据集编码.字段}；拖拽结束后清空
let draggableFieldLabel: string | null = null

const cellForm = reactive({
  coordinate: '',
  value: '',
  r: 0,
  c: 0,
  auto: false,
  autoIsShow: false,
  dynamic: false, // 是否动态单元格（含 #{ 占位符）
  merged: false, // 是否合并单元格（合并的动态单元格只支持纵向扩展、不分组）
  expand: 'v', // 扩展方向：v 纵向、h 横向
  group: false, // 是否分组
  hideIf: '' // 隐藏行条件
})

/**
 * 导入 xlsx：按解析出的工作簿快照（服务端或浏览器处理，不落库）重建表格、替换当前内容；用户点保存才写库。
 * 查看设置、已加入的数据集保持不变。正在保存、表格未就绪时不替换；导入的工作簿挂载失败时恢复导入前的内容（含未保存的修改）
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
    // 当前没有可用的表格（如上次加载失败）：挂载失败时没有可恢复的内容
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

/** 返回：有上一页时后退，否则回到数据报表列表 */
function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/report/aj/document')
  }
}

/** 加载已保存的设计：创建表格，再加入已引用且仍开启的数据集 */
async function design() {
  if (!reportCode) {
    message.error('缺少报表编码 reportCode')
    return
  }
  // 按报表编码取详情（没有保存过内容时只有报表基本信息）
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
  // 还没有保存过内容时为空，表格新建一个空工作簿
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
  // 数据集都加载完再创建表格（同工作台）：ready 之后才能保存，避免未加载完的绑定、参数被保存覆盖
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
  dataSet.value.push({ code, name: code, type: '', sampleFields: [], unavailable: true })
  activeNames.value = [...activeNames.value, code]
}

/** 初始化表格（导入 xlsx 后同样）：重建时取消图表的选中；创建成功才就绪（ready），返回是否创建成功 */
async function createSheet(snapshot: Record<string, any> | null) {
  currentChart.value = null
  activeTab.value = 'first'
  ready.value = false
  try {
    await frameRef.value!.create(snapshot, { mode: 'edit' })
    ready.value = true
    return true
  } catch (error) {
    // 加载失败时 UniverSheet 已在组件内给出提示
    console.error(error)
    return false
  }
}

/** 选区变化：右侧显示当前单元格的值与扩展属性（在单元格的 custom 里） */
function handleSelection(cell: UniverCellInfo) {
  const text = String(cell.value ?? '')
  cellForm.coordinate = cell.row + ',' + cell.column
  cellForm.r = cell.row
  cellForm.c = cell.column
  cellForm.value = cell.formula || text
  cellForm.autoIsShow = true
  // 静态数据（不含 #{ 占位符）的单元格才可自动扩展
  cellForm.auto = !text.includes('#{') && cell.custom.auto == '1'
  // 动态单元格的扩展方式
  cellForm.dynamic = text.includes('#{')
  cellForm.merged = cell.merged
  cellForm.expand = cell.custom.expand === 'h' ? 'h' : 'v'
  cellForm.group = cell.custom.group == '1'
  cellForm.hideIf = cell.custom.hideIf ?? ''
  if (activeTab.value !== 'chart') {
    activeTab.value = 'first'
  }
}

/** 字段拖放到单元格上：写入占位符 */
function handleDrop(cell: { row: number; column: number }) {
  if (!draggableFieldLabel) {
    return
  }
  frameRef.value?.setCellValue(cell.row, cell.column, draggableFieldLabel)
}

/** 开始拖拽字段：记下要写进单元格的占位符 */
function onDragStart(setCode: string, evt: SortableEvent) {
  const dataset = dataSet.value.find((item) => item.code === setCode)
  // 列名称：优先按拖拽起点的下标取，取不到时退回元素文本
  const field = evt.oldIndex == null ? undefined : dataset?.sampleFields[evt.oldIndex]
  const fieldLabel = field ?? evt.item.innerText
  draggableFieldLabel = '#{' + setCode + '.' + String(fieldLabel).trim() + '}'
}

/** 结束拖拽：drop 先于 dragend，此时落点已处理完 */
function onDragEnd() {
  draggableFieldLabel = null
}

/** 加载可选的数据集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/** 保存：提交工作簿快照，连同数据集编码、参数默认值、报表编号和版本号；表格未就绪、导入进行中（解析、挂载）不保存，同按钮 */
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
    let data: AjDocumentDesignReqVO
    try {
      // 先提交正在编辑的单元格（同在单元格里按回车）：点保存时输入框还开着的话，不提交取到的是修改前的值
      await frameRef.value!.endEditing()
      // 图表里的单元格数据按表格当前的内容刷新后再取快照
      syncChartData()
      const snapshot = frameRef.value!.getSnapshot()
      // 合并的动态单元格后端只支持纵向扩展、不分组：先合并后设置、或设置后再合并的，不允许保存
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
      data = {
        reportId,
        reportCode,
        setCodes: dataSet.value.map((item) => item.code),
        setParam: JSON.stringify(setParams),
        content: JSON.stringify(snapshot),
        version: excelVersion
      }
    } catch (error) {
      // 表格未就绪等本地错误
      if (error instanceof Error) {
        message.error(error.message)
      }
      return
    }
    // 版本号或报表编号不一致（别人已保存，或报表已删除重建）时后端返回冲突提示，不覆盖；需刷新后再改
    excelVersion = await designDocument(data)
    message.success('保存成功')
  } finally {
    saving.value = false
  }
}

/**
 * 找出设置了横向扩展或分组的合并动态单元格，返回「工作表 单元格」，没有时返回 undefined。
 * 合并区域里的每一格都查：左上角之外被盖住的格也可能留有内容（如导入、迁移来的模板），同旧设计器对带合并信息的单元格逐个检查
 */
function findMergedLayoutCell(snapshot: Record<string, any>): string | undefined {
  for (const sheetId of snapshot.sheetOrder ?? []) {
    const sheet = snapshot.sheets?.[sheetId]
    for (const merge of sheet?.mergeData ?? []) {
      // 只看有内容的行、列，整行整列的合并也不会逐格空转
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

// ========== 图表（上游跟进 AF.24：原图表插件的插入、设置换引擎后重做，图表设置的结构不变） ==========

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
  activeTab.value = 'chart'
}

/** 点击表格里的图表：右侧显示它的设置 */
function selectChart(chartId: string) {
  const found = frameRef.value?.listCharts().find((item) => item.id === chartId)
  if (!found) {
    return
  }
  currentChart.value = found.chart
  activeTab.value = 'chart'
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
  // 图表的数据区域只能在图表所在的工作表里（同旧设计器；数据区域只记行列，预览、导出都按图表所在的工作表取数）：
  // 选区在别的工作表时明确拒绝，图表不变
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
  activeTab.value = 'first'
}

/**
 * 各图表的 chartData 按数据区域当前的单元格内容刷新（保存前调用），图表随之重画；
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
  dataSetVisible.value = false
  for (const item of dataSetSelection.value) {
    await addDataSet(item.code)
  }
}

/**
 * 按数据集编码取字段与参数并加入（get-by-code 只披露设计器需要的最少字段）；已加入的不重复加
 *
 * @return 是否已加入（含之前已加入）；取不到数据集时为 false
 */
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
  dataSet.value.push({ ...data, sampleFields: data.sampleFields ?? [] })
  activeNames.value = [...activeNames.value, data.code]
  return true
}

/** 移除已加入的数据集 */
function removeDataSet(target: AjDataSetCodeRespVO) {
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

/** 打开查看设置：按表格当前的工作表（含导入、新增、改名后未保存的）填充展示分页的工作表选项 */
function openViewConfig() {
  try {
    sheets.value = listSheets(frameRef.value?.getSnapshot())
  } catch {
    // 表格未就绪：工作表选项为空，展示分页默认第一个可见的工作表
    sheets.value = []
  }
  viewConfigLoaded.value = true
  viewConfigVisible.value = true
}

/** 切换当前单元格的自动扩展 */
function handleAutoChange(auto: string | number | boolean) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, { auto: auto ? '1' : '0' })
}

/** 切换当前动态单元格的扩展方向 */
function handleExpandChange(expand: string | number | boolean | undefined) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, { expand: expand === 'h' ? 'h' : 'v' })
}

/** 切换当前动态单元格的分组 */
function handleGroupChange(group: string | number | boolean) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, { group: group ? '1' : '0' })
}

/** 修改当前动态单元格的隐藏行条件；清空时去掉该属性 */
function handleHideIfChange(hideIf: string) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, { hideIf: hideIf.trim() })
}

/** 初始化 */
onMounted(async () => {
  if (!hasDesignPermission) {
    return
  }
  // 工作台由 WorkbenchDesigner 自己加载
  if (designerMode === 'workbench') {
    return
  }
  await loadDataSetOptions()
  await design()
})
</script>

<template>
  <WorkbenchDesigner v-if="designerMode === 'workbench'" />
  <div
    v-else
    class="box-border h-100vh w-full flex overflow-hidden border border-[#d7dde4] border-solid bg-white"
  >
    <el-result
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有 Excel 报表的设计权限（${AJ_PERMISSION.DOCUMENT.design}），请联系管理员`"
    />
    <template v-else>
      <!-- 左侧：数据集及字段，字段可拖进单元格 -->
      <div
        class="aj-excel-designer__datasets box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-r border-r-[#e8eaec] border-r-solid p-20px text-14px"
      >
        <div class="leading-30px">
          数据集管理
          <el-button class="ml-20px align-middle !text-16px" link @click="dataSetVisible = true">
            <Icon icon="ep:circle-plus" />
          </el-button>
        </div>
        <el-collapse v-model="activeNames">
          <el-collapse-item
            v-for="item in dataSet"
            :key="item.code"
            :title="item.unavailable ? item.name + '（已停用或不可选）' : item.name"
            :name="item.code"
          >
            <el-popconfirm :title="'确定删除' + item.name + '吗？'" @confirm="removeDataSet(item)">
              <template #reference>
                <el-button link class="absolute right-30px top-10px !text-[#333]">
                  <Icon icon="ep:close" />
                </el-button>
              </template>
            </el-popconfirm>
            <div v-if="item.unavailable" class="ml-10px text-12px leading-20px text-[#909399]">
              保存时保留该绑定，不能拖入新字段；不再需要时删除
            </div>
            <AjFieldDraggable
              v-else
              v-model="item.sampleFields"
              :sort="false"
              group="people"
              class="ml-10px"
              @start="onDragStart(item.code, $event)"
              @end="onDragEnd"
            >
              <div
                v-for="field in item.sampleFields"
                :key="field"
                class="relative m-0 block w-full cursor-pointer leading-30px"
              >
                <div class="px-10px hover:bg-[#f7fafd]">
                  <span>{{ field }}</span>
                </div>
              </div>
            </AjFieldDraggable>
          </el-collapse-item>
        </el-collapse>
      </div>

      <!-- 中间：工具栏与表格 -->
      <div class="relative min-w-0 flex-auto">
        <div class="aj-excel-designer__toolbar absolute left-3px top-5px z-100 flex items-center">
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
            <el-button link @click="insertChart">
              <Icon icon="ep:histogram" />
            </el-button>
          </el-tooltip>
          <!-- 报表管理里的报表名称（只读）：名称在报表管理里修改 -->
          <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">
            {{ reportName }}
          </span>
        </div>
        <!-- 字段从左侧拖到单元格上：落点由表格给出（drop 事件） -->
        <div class="absolute inset-x-0 bottom-0 top-45px" @dragover.prevent>
          <UniverSheet
            ref="frameRef"
            @selection="handleSelection"
            @drop="handleDrop"
            @chart-click="selectChart"
          />
        </div>
      </div>

      <!-- 右侧：当前单元格配置 -->
      <div
        class="box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-l border-l-[#e8eaec] border-l-solid p-20px text-14px"
      >
        <el-tabs v-model="activeTab">
          <el-tab-pane label="基础配置" name="first">
            <el-form :model="cellForm" label-width="70px">
              <el-form-item label="坐标">
                <el-input v-model="cellForm.coordinate" />
              </el-form-item>
              <el-form-item label="值">
                <el-input v-model="cellForm.value" />
              </el-form-item>
              <el-form-item v-if="cellForm.autoIsShow" label="自动扩展">
                <el-col :span="12">
                  <el-switch v-model="cellForm.auto" @change="handleAutoChange" />
                </el-col>
                <el-col :span="12">
                  <el-tooltip
                    effect="dark"
                    content="只针对静态数据的单元格，具体参考文档"
                    placement="top"
                  >
                    <Icon icon="ep:question-filled" />
                  </el-tooltip>
                </el-col>
              </el-form-item>
              <!-- 动态单元格的扩展方式（上游跟进 UP-F05）：横向扩展、分组（交叉表）、条件隐藏行 -->
              <template v-if="cellForm.dynamic">
                <el-form-item label="扩展方向">
                  <el-radio-group v-model="cellForm.expand" @change="handleExpandChange">
                    <el-radio value="v">纵向</el-radio>
                    <!-- 合并的动态单元格后端只支持纵向扩展、不分组，不允许选 -->
                    <el-radio value="h" :disabled="cellForm.merged && cellForm.expand !== 'h'">
                      横向
                    </el-radio>
                  </el-radio-group>
                </el-form-item>
                <el-form-item label="分组">
                  <el-col :span="12">
                    <el-switch
                      v-model="cellForm.group"
                      :disabled="cellForm.merged && !cellForm.group"
                      @change="handleGroupChange"
                    />
                  </el-col>
                  <el-col :span="12">
                    <el-tooltip
                      effect="dark"
                      content="相同的值只出一格；同一行左侧有纵向分组、或同一列上方有横向分组的单元格按分组汇总（数值求和），两者都有即交叉表"
                      placement="top"
                    >
                      <Icon icon="ep:question-filled" />
                    </el-tooltip>
                  </el-col>
                </el-form-item>
                <el-form-item v-if="cellForm.merged" label=" ">
                  <span class="text-12px text-[var(--el-text-color-secondary)]">
                    合并的单元格只支持纵向扩展、不分组
                  </span>
                </el-form-item>
                <el-form-item v-if="cellForm.expand !== 'h'" label="隐藏行">
                  <el-input
                    v-model="cellForm.hideIf"
                    placeholder="如 <0、=0、空"
                    clearable
                    @change="handleHideIfChange"
                  />
                </el-form-item>
              </template>
            </el-form>
          </el-tab-pane>
          <!-- 图表设置：点击表格里的图表后显示 -->
          <el-tab-pane v-if="currentChart" label="图表" name="chart">
            <ChartPanel
              :options="currentChart.chartOptions"
              @change="updateCurrentChart"
              @use-selection="useSelectionAsChartRange"
              @remove="removeCurrentChart"
            />
          </el-tab-pane>
        </el-tabs>
      </div>

      <el-dialog v-model="dataSetVisible" title="数据集管理">
        <el-table
          :data="dataSetOptions"
          tooltip-effect="dark"
          class="w-full"
          max-height="60vh"
          @selection-change="(rows: AjDataSetRespVO[]) => (dataSetSelection = rows)"
        >
          <el-table-column type="selection" width="55" />
          <el-table-column label="数据集名称" width="120" prop="name" />
          <el-table-column prop="description" label="数据集描述" width="180" />
          <el-table-column prop="code" label="数据集编码" show-overflow-tooltip />
        </el-table>
        <template #footer>
          <el-button @click="dataSetVisible = false">取 消</el-button>
          <el-button type="primary" @click="addSelectedDataSets">确定 </el-button>
        </template>
      </el-dialog>

      <!-- 查看设置（上游跟进 UP-F01、UP-F03、UP-F04）：首次打开时才加载组件，确定后随“保存”写入报表 -->
      <ViewConfigDialog
        v-if="viewConfigLoaded"
        v-model="viewConfigVisible"
        :config="viewConfig"
        :data-sets="dataSet.filter((item) => !item.unavailable)"
        :sheets="sheets"
        @confirm="(config: AjExcelViewConfig) => (viewConfig = config)"
      />

      <!-- 导入 xlsx：解析成功即替换工作簿；导入与保存互斥 -->
      <XlsxImportForm
        ref="importRef"
        v-model:loading="importing"
        entry="sheets"
        :disabled="saving || !ready"
        :apply="applyImport"
      />
    </template>
  </div>
</template>

<style scoped lang="scss">
// 工具栏的图标按钮：覆盖 el-button 链接按钮的内边距、字号、颜色
.aj-excel-designer__toolbar :deep(.el-button) {
  padding: 0 6px;
  font-size: 18px;
  color: #000;
}

// 数据集折叠面板去掉上下边框；relative 是删除按钮（absolute）的定位参照
.aj-excel-designer__datasets {
  :deep(.el-collapse) {
    position: relative;
    border-top: 0;
    border-bottom: 0;
  }

  :deep(.el-collapse-item__header) {
    border-bottom: 0 !important;
  }
}
</style>
