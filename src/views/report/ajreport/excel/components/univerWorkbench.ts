/**
 * Excel 设计器工作台（yudao-univer Workbench）的类型、可用性判断与加载。
 *
 * 工作台是资源包的 sheets-workbench 入口（Univer 表格 + yudao-univer 的左栏、属性面板，按 AJ 合同删减），只给 Excel 设计器用；
 * 与 sheets、docs 入口在同一个资源包、同一份清单里，地址同样是 VITE_AJREPORT_UNIVER_BASE_URL；后台预览、匿名分享仍用 sheets 入口。
 * 1. 设计器打开时读清单：有接口版本一致的 sheets-workbench 入口时用工作台，否则（旧资源包如 1.6.2-yu.1、接口版本不一致、清单读不到）
 *    用经典设计器；地址带 designer=classic 时直接用经典设计器。两者保存的内容相同；
 * 2. 清单缓存、完整性校验（SRI）、入口的版本与接口版本校验都在 univerRuntime.ts，这里只声明工作台的接口。
 */
import {
  attachUniverEntryStyle,
  checkUniverEntry,
  loadUniverEntry,
  loadUniverManifest,
  type AjExcelChart,
  type UniverCellInfo,
  type UniverChartInstance,
  type UniverHandle,
  type UniverManifest
} from './univerRuntime'

/** 工作台入口名 */
export const UNIVER_WORKBENCH_ENTRY = 'sheets-workbench' as const
/** 字段树的数据集：fields 是字段名，键为「数据集编码.字段」；unavailable 的数据集只显示、不列字段 */
export interface UniverWorkbenchDataset {
  code: string
  name?: string
  fields?: string[]
  unavailable?: boolean
}

/** 合同摘要（保存前检查），说明见资源包 sheets-workbench.js 的 summarizeContract */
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
  /** 图表由宿主的 ECharts 画在运行时提供的容器里（见 UniverSheet.vue） */
  renderChart?: (
    element: HTMLElement,
    chart: AjExcelChart,
    context: { mode: 'edit'; chartId: string }
  ) => UniverChartInstance | void
  onSelection?: (cell: UniverCellInfo) => void // 选区变化
  onDrop?: (cell: { row: number; column: number; sheetId: string }) => void // 字段拖入单元格
  onBlocked?: (info: UniverWorkbenchBlocked) => void // 组件被拦截的命令（显示原因）
}

/** mountWorkbench 返回的句柄：sheets 入口的句柄加字段树、合同摘要、拦截记录 */
export interface UniverWorkbenchHandle extends UniverHandle {
  setDatasets: (datasets: UniverWorkbenchDataset[]) => void
  summarize: () => UniverWorkbenchContractSummary
  getBlocked: () => (UniverWorkbenchBlocked & { at: string })[]
  /** 右侧属性面板是否显示；显示或收起（1.6.2-yu.1-xwb.2 起有） */
  isInspectorOpen?: () => boolean
  setInspectorOpen?: (open: boolean) => void
}

/** sheets-workbench 入口的运行时模块 */
export interface UniverWorkbenchRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  BLOCKED_COMMANDS: Record<string, string>
  createEmptySnapshot: () => Record<string, any>
  summarizeContract: (snapshot: Record<string, any>) => UniverWorkbenchContractSummary
  mountWorkbench: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: UniverWorkbenchMountOptions
  ) => Promise<UniverWorkbenchHandle>
}

/** Excel 设计器能否用工作台（资源包清单里有接口版本一致的 sheets-workbench 入口）；不能用时给出原因 */
export const checkExcelWorkbench = () => checkUniverEntry(UNIVER_WORKBENCH_ENTRY)

/** 加载工作台入口脚本（不挂样式，样式见 attachUniverWorkbenchStyle）；并发调用共用同一次加载 */
export const loadUniverWorkbench = async (): Promise<{
  runtime: UniverWorkbenchRuntime
  manifest: UniverManifest
}> => {
  const runtime = await loadUniverEntry<UniverWorkbenchRuntime>(
    UNIVER_WORKBENCH_ENTRY,
    (module) =>
      typeof module.mountWorkbench === 'function' && typeof module.summarizeContract === 'function',
    { withStyle: false }
  )
  return { runtime, manifest: await loadUniverManifest() }
}

/**
 * 挂上工作台的样式（带完整性校验），返回释放函数：组件离开时调用，样式不留在其他页面上（引用计数见 univerRuntime.ts）
 */
export const attachUniverWorkbenchStyle = (): Promise<() => void> =>
  attachUniverEntryStyle(UNIVER_WORKBENCH_ENTRY)
