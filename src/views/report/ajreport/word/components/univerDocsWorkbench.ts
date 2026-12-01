/**
 * Word 设计器工作台（资源包的 docs-workbench 入口）的类型、可用性判断与加载。
 *
 * 工作台与 docs、sheets 入口在同一个资源包、同一份清单里，地址同样是 VITE_AJREPORT_UNIVER_BASE_URL（见 excel/components/univerRuntime.ts）；
 * 只有 Word 设计器用它，后台预览、匿名分享仍用 docs 入口（只读查看，不加载工作台）。
 * 1. 设计器打开时读清单：有 docs-workbench 入口且接口版本与前端一致时用工作台，否则（旧资源包、接口版本不一致、清单读不到）用经典设计器；
 *    地址带 designer=classic 时直接用经典设计器。两者保存的内容相同；
 * 2. 清单缓存、入口脚本与样式的完整性校验（SRI）、入口的版本与接口版本校验都由共用的 univerRuntime.ts 做（与 sheets、docs 入口同一份清单）；
 *    同一页面入口脚本只加载一次，失败后清掉，下次进入可以重试；
 * 3. 工作台的样式（Univer 与 yudao-univer docs-ui 的全局样式）只在设计器页面上：最后一个设计器离开时移除，再次进入时重新挂上。
 */
import {
  attachUniverEntryStyle,
  checkUniverEntry,
  getUniverIoCapabilities,
  loadUniverEntry,
  type UniverIoCapabilities
} from '../../excel/components/univerRuntime'
import type {
  AjWordActiveRow,
  AjWordBrowserImportWarning,
  AjWordRowLoop,
  AjWordSelection
} from './univerDocs'

/** 工作台入口名 */
export const UNIVER_DOCS_WORKBENCH_ENTRY = 'docs-workbench' as const
/** 前端按这个接口版本调用工作台入口 */
export const UNIVER_DOCS_WORKBENCH_API = 1

/** 字段树的数据集：fields 是字段名，字段键为「数据集编码.字段」 */
export interface AjWordWorkbenchDataset {
  code: string
  name?: string
  fields: string[]
}

/** 被拦截的组件能力 */
export interface AjWordWorkbenchBlocked {
  commandId: string
  reason: string
}

/** 合同摘要（保存前检查），说明见资源包 docs-workbench.js 的 summarizeContract */
export interface AjWordContractSummary {
  textTokens: { where: string; token: string }[]
  sdts: {
    where: string
    rangeId: string
    alias: string
    tag: string
    bindingPath: string
    effectivePath: string
    bindBy: '' | 'bindingPath' | 'xpath' | 'tag'
  }[]
  tableRowLoops: Record<string, AjWordRowLoop>
  metadataKeys: string[]
  hasTemplateResource: boolean
}

/** mountWorkbench 的选项 */
export interface AjWordWorkbenchMountOptions {
  datasets?: AjWordWorkbenchDataset[] // 左栏字段树的数据集
  onSelection?: (selection: AjWordSelection) => void // 光标、选区变化
  onBlocked?: (blocked: AjWordWorkbenchBlocked) => void // 组件被拦截的能力（显示原因）
  onNotice?: (text: string) => void // 需要告知用户的结果
}

/** mountWorkbench 返回的句柄 */
export interface AjWordWorkbenchHandle {
  save: () => Record<string, any>
  dispose: () => void
  setDatasets: (datasets: AjWordWorkbenchDataset[]) => void
  getActiveRow: () => AjWordActiveRow | null
  setRowLoop: (tableId: string, rowIndex: number, config: AjWordRowLoop | null) => boolean
  getRowLoops: () => Record<string, AjWordRowLoop>
  summarize: () => AjWordContractSummary
  insertText: (text: string) => boolean
  getBlocked: () => (AjWordWorkbenchBlocked & { at: string })[]
}

/** docs-workbench 入口的运行时模块 */
export interface UniverDocsWorkbenchRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  BLOCKED_COMMANDS: Record<string, string>
  createEmptyDocument: () => Record<string, any>
  summarizeContract: (snapshot: Record<string, any> | null) => AjWordContractSummary
  mountWorkbench: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: AjWordWorkbenchMountOptions
  ) => Promise<AjWordWorkbenchHandle>
  io: {
    encodeDocx: (snapshot: Record<string, any>) => Uint8Array<ArrayBuffer>
    decodeDocx: (
      bytes: Uint8Array,
      name?: string
    ) => Promise<{ snapshot: Record<string, any>; warnings: AjWordBrowserImportWarning[] }>
  }
}

/**
 * Word 设计器能否用工作台：资源包清单里有接口版本一致的 docs-workbench 入口。
 * 不能用（含没有配置资源地址、清单读不到）时返回原因，设计器改用经典设计器（经典设计器会自己提示资源地址的问题）
 */
export const checkWordWorkbench = (): Promise<{ available: boolean; reason: string }> =>
  checkUniverEntry(UNIVER_DOCS_WORKBENCH_ENTRY)

/** 工作台入口声明的浏览器处理能力；未声明时只有服务端 */
export const getWordWorkbenchIoCapabilities = (): Promise<UniverIoCapabilities> =>
  getUniverIoCapabilities(UNIVER_DOCS_WORKBENCH_ENTRY)

/** 加载工作台入口脚本（不挂样式，样式见 attachWordWorkbenchStyle）；并发调用共用同一次加载 */
export const loadUniverDocsWorkbench = (): Promise<UniverDocsWorkbenchRuntime> =>
  loadUniverEntry<UniverDocsWorkbenchRuntime>(
    UNIVER_DOCS_WORKBENCH_ENTRY,
    (runtime) => typeof runtime.mountWorkbench === 'function' && !!runtime.io,
    { withStyle: false }
  )

/**
 * 挂上工作台的样式（带完整性校验），返回释放函数：设计器离开时调用；同时在用的页面共用一份，最后一个释放后移除（引用计数见 univerRuntime.ts）
 */
export const attachWordWorkbenchStyle = (): Promise<() => void> =>
  attachUniverEntryStyle(UNIVER_DOCS_WORKBENCH_ENTRY)
