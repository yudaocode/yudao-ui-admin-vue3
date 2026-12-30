/**
 * Excel 设计器工作台（yudao-univer Workbench）的类型、AJ 合同选项与加载。
 *
 * 工作台是通用资源包（@yudaocode/univer-runtime-bundle）的 sheets-workbench 入口（Univer 表格 + yudao-univer 的左栏、属性面板），
 * 只给 Excel 设计器用（地址带 designer=classic 时用同一资源包 sheets 入口的经典设计器）；后台预览、匿名分享用 sheets 入口。
 * 1. 清单缓存、完整性校验（SRI）、入口的版本与接口版本校验都在 document/utils/univer-runtime.ts，这里只声明工作台的接口；
 * 2. AJ 合同（占位符语法、ajFormat、图表组件键、界面裁剪、被拦截的命令）由宿主挂载时传入：取值都在本文件，
 *    Excel 经典、工作台两个挂载处共用；合同摘要（summarizeContract）也由宿主计算。
 */
import type {
  AjExcelChart,
  UniverCellInfo,
  UniverChartInstance,
  UniverHandle,
  UniverManifest,
  UniverMountOptions
} from '@/views/report/ajreport/document/utils'

import {
  attachUniverEntryStyle,
  loadUniverEntry,
  loadUniverManifest
} from '@/views/report/ajreport/document/utils'

export const UNIVER_WORKBENCH_ENTRY = 'sheets-workbench' as const // 工作台入口名
/** 字段树的数据集：fields 是字段名，键为「数据集编码.字段」；unavailable 的数据集只显示、不列字段 */
export interface UniverWorkbenchDataset {
  code: string
  name?: string
  fields?: string[]
  unavailable?: boolean
}

/** 合同摘要（保存前检查），由 summarizeContract 计算 */
export interface UniverWorkbenchContractSummary {
  sheets: { id: string; name: string; inOrder: boolean; cells: number; merges: number }[]
  charts: number
  drawings: number
  ajFormat: Record<string, any> | null
  boundCells: number
  foreignKeys: { where: string; key: string }[]
  resources: string[]
}

/** 被拦截的组件命令 */
export interface UniverWorkbenchBlocked {
  commandId: string
  reason: string
}

/** mountWorkbench 的选项 */
export interface UniverWorkbenchMountOptions {
  datasets?: UniverWorkbenchDataset[] // 左栏字段树的数据集
  renderChart?: (
    element: HTMLElement,
    chart: AjExcelChart,
    context: { mode: 'edit'; chartId: string; sheetId?: string }
  ) => UniverChartInstance | void // 图表由宿主的 ECharts 画在运行时提供的容器里（见 univer-sheet.vue）
  onSelection?: (cell: UniverCellInfo) => void // 选区变化
  onDrop?: (cell: { row: number; column: number; sheetId: string }) => void // 字段拖入单元格
  onBlocked?: (info: UniverWorkbenchBlocked) => void // 组件被拦截的命令（显示原因）
  // 以下为宿主传入的 AJ 合同选项（取值见本文件的 AJ_*）
  cellMetaLayout?: UniverMountOptions['cellMetaLayout']
  placeholderSyntax?: UniverMountOptions['placeholderSyntax']
  implicitExpand?: UniverMountOptions['implicitExpand']
  dragFieldMimeTypes?: string[] // 拖入单元格时读取的字段 MIME，按顺序取第一个有值的
  chartComponentKey?: string
  prepareSnapshot?: UniverMountOptions['prepareSnapshot']
  transformSavedSnapshot?: UniverMountOptions['transformSavedSnapshot']
  features?: Record<string, boolean>
  hiddenMenus?: string[]
  blockedCommands?: Record<string, string>
  localeOverrides?: Record<string, any>
}

/** mountWorkbench 返回的句柄：sheets 入口的句柄加字段树、拦截记录（合同摘要由宿主的 summarizeContract 计算） */
export interface UniverWorkbenchHandle extends UniverHandle {
  setDatasets: (datasets: UniverWorkbenchDataset[]) => void
  getBlocked: () => (UniverWorkbenchBlocked & { at: string })[]
  isInspectorOpen: () => boolean // 右侧属性面板是否显示；显示或收起
  setInspectorOpen: (open: boolean) => void
}

/** sheets-workbench 入口的运行时模块 */
export interface UniverWorkbenchRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  createEmptySnapshot: () => Record<string, any>
  mountWorkbench: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: UniverWorkbenchMountOptions
  ) => Promise<UniverWorkbenchHandle>
}

const AJ_FORMAT_KEY = 'ajFormat' // 快照格式版本标记，同后端 AjUniverSnapshotUtil
const AJ_FORMAT = { type: 'univer', version: 1 }
const RESOURCE_DRAWING = 'SHEET_DRAWING_PLUGIN' // 绘图资源的名称
const DRAWING_TYPE_DOM = 8 // 浮动 DOM 的绘图类型
export const AJ_CHART_COMPONENT_KEY = 'AjExcelChart' // 图表的组件键，见后端 AjUniverSnapshotUtil

/** 挂载前：快照没有格式标记时补上 ajFormat */
const ajPrepareSnapshot: NonNullable<UniverMountOptions['prepareSnapshot']> = (snapshot) => {
  snapshot.custom = snapshot.custom || {}
  if (!snapshot.custom[AJ_FORMAT_KEY]) {
    snapshot.custom[AJ_FORMAT_KEY] = { ...AJ_FORMAT }
  }
  return snapshot
}

/** 保存时：写回 ajFormat（后端据此识别 Univer 快照） */
const ajTransformSavedSnapshot: NonNullable<UniverMountOptions['transformSavedSnapshot']> = (
  snapshot
) => {
  snapshot.custom = snapshot.custom || {}
  snapshot.custom[AJ_FORMAT_KEY] = { ...AJ_FORMAT }
  return snapshot
}

export const AJ_SHEETS_CONTRACT_OPTIONS = {
  // 单元格属性只写顶层 expand、group（'1'、'0'）、hideIf、auto（'1'），不写 yudaoMeta
  cellMetaLayout: 'flat',
  // 固定 #{数据集.字段}
  placeholderSyntax: 'hash',
  // 没设 expand 的占位符按纵向扩展（角标同）：只有 'h' 横向
  implicitExpand: 'v',
  chartComponentKey: AJ_CHART_COMPONENT_KEY,
  prepareSnapshot: ajPrepareSnapshot,
  transformSavedSnapshot: ajTransformSavedSnapshot
} satisfies Pick<
  UniverMountOptions,
  | 'cellMetaLayout'
  | 'placeholderSyntax'
  | 'implicitExpand'
  | 'chartComponentKey'
  | 'prepareSnapshot'
  | 'transformSavedSnapshot'
> // Excel 经典（sheets）、工作台（sheets-workbench）两个入口共用的 AJ 合同选项

/**
 * 工作台的界面裁剪：只留数据集绑定与 AJ 后端读取的单元格属性，其余面板项关闭；
 * contextualCellBinding：属性面板按单元格区分，绑定格只显示 expand、group、hideIf，静态格只显示 auto，合并格不能新设横向扩展、分组（已有的保留）
 */
const AJ_WORKBENCH_FEATURES: Record<string, boolean> = {
  datasetBinding: true,
  printTemplate: false,
  sampleDataFill: false,
  syntaxSelector: false,
  advancedCellBinding: false,
  contextualCellBinding: true,
  visualTab: false,
  analyticsTab: false,
  fillTab: false,
  aiCopilot: false,
  versionHistory: false,
  loopBlocks: false,
  outlines: false,
  queryParamsConfig: false,
  builtinPreviewModal: false
}

const AJ_WORKBENCH_HIDDEN_MENUS = [
  'yudao-sheets-ui.menu.import',
  'yudao-sheets-ui.menu.export',
  'yudao-sheets-ui.menu.fill-dataset',
  'yudao-sheets-ui.menu.print-preview'
] // 隐藏的组件菜单，保留「属性面板」开关

/** 工作台里不开放的组件命令：命令编号 → 原因。菜单隐藏之外，执行前再拦一次 */
const AJ_WORKBENCH_BLOCKED_COMMANDS: Record<string, string> = {
  'yudao-sheets-ui.operation.import-file':
    '组件自带的导入只应用第一张工作表；请用顶部「导入xlsx」（整个工作簿替换）',
  'yudao-sheets.command.apply-imported-sheet':
    '只替换当前（第一张）工作表的数据，会丢其他工作表；导入请用顶部「导入xlsx」',
  'yudao-sheets-ui.operation.open-modal':
    '组件自带的动态展开预览、套打与导出在浏览器里填数；请用顶部「预览」，导出、打印在查看器里',
  'yudao-sheets-ui.operation.fill-sample-dataset':
    '样例填数会把示例数据写进模板；AJ 的数据由服务端预览按数据集取数',
  'yudao-sheets.command.fill-dataset':
    '浏览器填数会把数据写进模板；AJ 的数据由服务端预览按数据集取数',
  'yudao-sheets.command.generate-pivot-sheet': '透视表不在 AJ 的 Excel 合同里，后端不处理',
  'yudao-sheets.command.toggle-group-collapse': '分组折叠不在 AJ 的 Excel 合同里，后端不处理',
  'sheets.command.toggle-tree-node': '树形折叠不在 AJ 的 Excel 合同里，后端不处理',
  'yudao-sheets.command.insert-fill-row': '填报行不在 AJ 的 Excel 合同里，后端不处理',
  'yudao-sheets.command.delete-fill-row': '填报行不在 AJ 的 Excel 合同里，后端不处理',
  'yudao-sheets.command.save-version': '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，不开放',
  'yudao-sheets.command.restore-version':
    '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，不开放',
  'yudao-sheets-ui.operation.update-features': '工作台的能力开关由 AJ 宿主决定'
}

export const AJ_WORKBENCH_OPTIONS = {
  ...AJ_SHEETS_CONTRACT_OPTIONS,
  // 组件左栏字段树的 MIME，外加 AJ 字段的 MIME
  dragFieldMimeTypes: ['application/x-yudao-sheet-field', 'application/x-aj-field'],
  features: AJ_WORKBENCH_FEATURES,
  hiddenMenus: AJ_WORKBENCH_HIDDEN_MENUS,
  blockedCommands: AJ_WORKBENCH_BLOCKED_COMMANDS,
  // 打印配置不开放：标题只说绑定与扩展
  localeOverrides: {
    yudaoSheets: {
      ribbon: { inspector: '单元格属性' },
      sidebar: { inspectorTitle: '单元格绑定与扩展' }
    }
  }
} satisfies UniverWorkbenchMountOptions // 工作台的 AJ 合同选项：在 AJ_SHEETS_CONTRACT_OPTIONS 之上加拖拽字段、界面裁剪、菜单与命令限制

/**
 * 合同摘要（保存前检查）：工作表、图表、格式标记、绑定格，以及不该出现在 AJ 快照里的 yudao 键
 * （cell.custom.yudaoMeta、_yudao* 填报跟踪、sheet.custom.yudao*、YUDAO_* 资源）
 */
export const summarizeContract = (
  snapshot: Record<string, any> | null | undefined
): UniverWorkbenchContractSummary => {
  const result: UniverWorkbenchContractSummary = {
    sheets: [],
    charts: 0,
    drawings: 0,
    ajFormat: null,
    boundCells: 0,
    foreignKeys: [],
    resources: []
  }
  if (!snapshot) {
    return result
  }
  result.ajFormat = snapshot.custom?.[AJ_FORMAT_KEY] || null
  result.resources = (snapshot.resources || [])
    .map((item: any) => item?.name)
    .filter(Boolean) as string[]
  for (const name of result.resources) {
    if (/^YUDAO/i.test(name)) {
      result.foreignKeys.push({ where: 'resources', key: name })
    }
  }
  // 绘图资源：{ 工作表编号: { data: { 绘图编号: 绘图项 } } }，data 是 JSON 字符串
  let drawings: Record<string, any> = {}
  const resource = (snapshot.resources || []).find((item: any) => item?.name === RESOURCE_DRAWING)
  if (resource?.data) {
    try {
      drawings = JSON.parse(resource.data) || {}
    } catch {
      drawings = {}
    }
  }
  for (const sheetId of Object.keys(drawings)) {
    const data = drawings[sheetId]?.data || {}
    for (const id of Object.keys(data)) {
      result.drawings++
      if (
        data[id]?.drawingType === DRAWING_TYPE_DOM &&
        data[id]?.componentKey === AJ_CHART_COMPONENT_KEY
      ) {
        result.charts++
      }
    }
  }
  const order: string[] = snapshot.sheetOrder || []
  for (const sheetId of Object.keys(snapshot.sheets || {})) {
    const sheet = snapshot.sheets[sheetId] || {}
    let cells = 0
    for (const key of Object.keys(sheet.custom || {})) {
      if (/^_?yudao/i.test(key)) {
        result.foreignKeys.push({ where: sheet.name || sheetId, key })
      }
    }
    const cellData = sheet.cellData || {}
    for (const r of Object.keys(cellData)) {
      for (const c of Object.keys(cellData[r] || {})) {
        const cell = cellData[r][c]
        if (!cell) {
          continue
        }
        cells++
        if (typeof cell.v === 'string' && cell.v.includes('#{')) {
          result.boundCells++
        }
        for (const key of Object.keys(cell.custom || {})) {
          if (/^_?yudao/i.test(key)) {
            result.foreignKeys.push({ where: `${sheet.name || sheetId}!${r},${c}`, key })
          }
        }
      }
    }
    result.sheets.push({
      id: sheetId,
      name: sheet.name || '',
      inOrder: order.includes(sheetId),
      cells,
      merges: (sheet.mergeData || []).length
    })
  }
  return result
}

/**
 * 检查 AJ 合同（工作台保存前、导入替换前）：每张工作表都在 sheetOrder 里、带 ajFormat、没有 yudao 的元数据键
 * （yudaoMeta、填报跟踪、YUDAO_* 资源）。返回全部问题，空为通过；有问题时不保存、不替换。
 * 导入的文件还没挂载，格式标记由挂载时补上（见 ajPrepareSnapshot），检查时传 requireFormat: false
 */
export const checkContract = (
  summary: UniverWorkbenchContractSummary,
  options: { requireFormat?: boolean } = {}
): string[] => {
  const problems: string[] = []
  if (options.requireFormat !== false && !summary.ajFormat) {
    problems.push('快照缺少格式标记 ajFormat')
  }
  const lost = summary.sheets.filter((sheet) => !sheet.inOrder)
  if (lost.length) {
    problems.push(
      `工作表 ${lost.map((sheet) => sheet.name || sheet.id).join('、')} 不在工作表顺序里`
    )
  }
  if (summary.foreignKeys.length) {
    const first = summary.foreignKeys
      .slice(0, 3)
      .map((item) => `${item.where} 的 ${item.key}`)
      .join('、')
    problems.push(
      `快照里有 AJ 后端不认识的组件数据（${first}${summary.foreignKeys.length > 3 ? ' 等' : ''}）`
    )
  }
  return problems
}

/** 加载工作台入口脚本（不挂样式，样式见 attachUniverWorkbenchStyle）；并发调用共用同一次加载 */
export const loadUniverWorkbench = async (): Promise<{
  runtime: UniverWorkbenchRuntime
  manifest: UniverManifest
}> => {
  const runtime = await loadUniverEntry<UniverWorkbenchRuntime>(
    UNIVER_WORKBENCH_ENTRY,
    (module) => typeof module.mountWorkbench === 'function',
    { withStyle: false }
  )
  return {
    runtime,
    manifest: await loadUniverManifest()
  }
}

/**
 * 挂上工作台的样式（带完整性校验），返回释放函数：组件离开时调用，样式不留在其他页面上（引用计数见 document/utils/univer-runtime.ts）
 */
export const attachUniverWorkbenchStyle = (): Promise<() => void> =>
  attachUniverEntryStyle(UNIVER_WORKBENCH_ENTRY)
