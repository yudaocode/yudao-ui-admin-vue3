/**
 * Word 设计器工作台（通用资源包 @yudaocode/univer-runtime-bundle 的 docs-workbench 入口）的类型、AJ 合同选项与加载。
 *
 * 工作台与 docs、sheets 入口在同一个资源包、同一份清单里，地址同样是 VITE_AJREPORT_UNIVER_BASE_URL（见 document/utils/univer-runtime.ts）；
 * 只有 Word 设计器用它（地址带 designer=classic 时用同一资源包 docs 入口的经典设计器），后台预览、匿名分享用 docs 入口。
 * 1. AJ 合同（占位符写法、页眉页脚拖入、保存剥离临时元数据、界面裁剪、被拦截的命令）由宿主挂载时传入，合同摘要也由宿主计算；
 * 2. 清单缓存、入口脚本与样式的完整性校验（SRI）、入口的版本与接口版本校验都由共用的 document/utils/univer-runtime.ts 做（与 sheets、docs 入口同一份清单）；
 *    同一页面入口脚本只加载一次，失败后清掉，下次进入可以重试；
 * 3. 工作台的样式（Univer 与 yudao-univer docs-ui 的全局样式）只在设计器页面上：最后一个设计器离开时移除，再次进入时重新挂上。
 */
import type { UniverIoCapabilities } from '@/views/report/ajreport/document/utils'
import type {
  AjWordActiveRow,
  AjWordBrowserImportWarning,
  AjWordRowLoop,
  AjWordSelection
} from './univer-docs'

import {
  attachUniverEntryStyle,
  getUniverIoCapabilities,
  loadUniverEntry
} from '@/views/report/ajreport/document/utils'

export const UNIVER_DOCS_WORKBENCH_ENTRY = 'docs-workbench' as const // 工作台入口名
export const UNIVER_DOCS_WORKBENCH_API = 1 // 前端按这个接口版本调用工作台入口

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

export const AJ_WORD_BLOCKED_COMMANDS: Record<string, string> = {
  'yudao-docs.command.fill-dataset':
    '浏览器填数会把数据写进模板；AJ 的数据由服务端预览按数据集取数',
  'yudao-docs-ui.operation.fill-sample-dataset':
    '样例填数会把示例值写进模板；AJ 的数据由服务端预览按数据集取数',
  'yudao-docs-ui.operation.import-file':
    '组件自带的导入会整体替换模板元数据；请用顶部「导入docx」（按次选择服务端或浏览器）',
  'yudao-docs-ui.operation.open-modal':
    '组件自带的套打预览与导出在浏览器填数；请用顶部「预览」，导出、打印在查看器里',
  'yudao-docs.command.replace-snapshot': '整体替换快照会覆盖模板元数据；导入请用顶部「导入docx」',
  'yudao-docs.command.set-mode': '工作台模式由 AJ 宿主决定',
  'yudao-docs.command.evaluate-table-formulas': '后端不支持表格公式，计算结果会写死进模板',
  'yudao-docs.command.set-track-changes': '修订留痕不在 AJ 的 Word 合同里，后端不处理',
  'yudao-docs.command.record-revision': '修订留痕不在 AJ 的 Word 合同里，后端不处理',
  'yudao-docs.command.resolve-revision': '修订留痕不在 AJ 的 Word 合同里，后端不处理',
  'yudao-docs.command.save-version':
    '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，工作台不开放',
  'yudao-docs.command.restore-version':
    '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，工作台不开放',
  'yudao-docs.command.insert-medical-formula': '专科公式块是 yudao 自有结构，AJ 后端不导出',
  'yudao-docs.command.insert-latex-formula': '数学公式块是 yudao 自有结构，AJ 后端不导出',
  'yudao-docs.command.insert-code-block': '代码块是 yudao 自有结构，AJ 后端不导出',
  'yudao-docs.command.insert-qr-or-barcode': '二维码 / 条码块是 yudao 自有结构，AJ 后端不导出',
  'yudao-docs.command.insert-callout': '标注块是 yudao 自有结构，AJ 后端不导出',
  'yudao-docs.command.insert-quote': '引用块是 yudao 自有结构，AJ 后端不导出',
  'yudao-docs.command.insert-doc-chart': '文档内图表是 yudao 自有结构，AJ 后端不导出',
  'yudao-docs.command.insert-doc-shape': '文档内形状是 yudao 自有结构，AJ 后端不导出',
  'yudao-docs.command.insert-repeating-section': '重复节控件 AJ 后端不填值',
  'yudao-docs.command.insert-toc': '自动目录靠浏览器生成，AJ 后端不刷新',
  'yudao-docs.command.refresh-toc': '自动目录靠浏览器生成，AJ 后端不刷新',
  'yudao-docs.command.insert-inline-formula': '行内公式的结果在浏览器算好写死进模板，AJ 后端不重算',
  'yudao-docs.command.recalculate-inline-formulas':
    '行内公式的结果在浏览器算好写死进模板，AJ 后端不重算',
  'yudao-docs.command.insert-bookmark': '书签不在 AJ 的 Word 合同里',
  'yudao-docs.command.set-active-role': '多方协同签署角色不在 AJ 的 Word 合同里'
} // 工作台里不开放的组件能力：命令编号 → 原因（经 blockedCommands 选项传入，执行前拦截）

export const AJ_WORD_HIDDEN_MENUS = [
  'yudao-docs-ui.menu.import',
  'yudao-docs-ui.menu.preview-export',
  'yudao-docs-ui.menu.fill-sample',
  'yudao-docs-ui.menu.form-check'
] // 隐藏的组件菜单：导入、套打预览导出、样例填数、表单校验弹窗

export const AJ_WORD_SDT_OUTSIDE_BODY =
  '绑定字段只能插入正文；页眉、页脚请把字段拖进去（写成 #{数据集.字段}），或用顶部「插入 #{} 文本」' // 光标在页眉页脚时点击插入绑定字段（SDT）的拦截原因：组件的插入命令只改正文

/**
 * docs-workbench 的 AJ 宿主选项（挂载时传入）：
 *   features：关掉后端不处理的面板（样例填数、预览弹窗、表格 / 行内公式、修订、AI、版本、签署角色、专科块、联动显隐、外观、校验），
 *             及 1.6.207 起可单独关的入口（控件填写辅助、目录、标题折叠、页眉页脚控件、动态域、文字方向、脚注、命名区域、级联规则、
 *             旧格式读写与批量合并、书签）；正文、页眉页脚的 #{} 文本与表格的增删行列、合并拆分、跨页表头照常，
 *             表格框线面板（extendedTableBorders）保持默认开启：全框线、外框线、无框线、自适应页宽后端按标准表格属性导出，
 *             同一开关下的首格斜线随面板一起显示；
 *             段落分页面板（paragraphAdvancedLayout）保持默认开启：「与下段同页」只有这里能设，后端 AjWordDocxWriter 导出 keepNext，
 *             同一开关下的段中不分页、制表位前导符、段落边框底纹、分隔线随面板一起显示；
 *             控件类型去掉起止日期区间、数组重复节；保留字段拖拽
 *   stripTransientMetadataOnSave：保存时 datasets、sampleData 恢复成快照原值（保留 tableRowLoops 等）
 */
export const AJ_WORD_WORKBENCH_HOST_OPTIONS = {
  placeholderSyntax: 'hash' as const,
  headerFooterDropMode: 'token' as const,
  blockHeaderFooterSdtInsert: AJ_WORD_SDT_OUTSIDE_BODY,
  stripTransientMetadataOnSave: true,
  hiddenMenus: AJ_WORD_HIDDEN_MENUS,
  blockedCommands: AJ_WORD_BLOCKED_COMMANDS,
  features: {
    sdtControls: true,
    datasetBinding: true,
    fieldDrag: true,
    sampleFill: false,
    builtinPreviewModal: false,
    tableFormulas: false,
    inlineFormulas: false,
    trackChanges: false,
    aiCopilot: false,
    versionHistory: false,
    coSigningRoles: false,
    specialBlocks: false,
    v204Blocks: false,
    controlComputedAndVisibleIf: false,
    controlVisualChrome: false,
    controlValidator: false,
    controlFormExtras: false,
    tocInsert: false,
    headingCollapse: false,
    headerFooterSdt: false,
    dynamicFields: false,
    textDirection: false,
    footnotes: false,
    docAreas: false,
    cascadeRules: false,
    legacyFormatIo: false,
    bookmarks: false,
    allowedSdtKinds: [
      'text',
      'richText',
      'number',
      'date',
      'dropDownList',
      'comboBox',
      'cascader',
      'radio',
      'multiSelect',
      'checkbox',
      'picture',
      'signature',
      'group'
    ]
  }
}

/** 合同摘要（保存前检查），实现见本文件的 summarizeContract */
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
  // 以下为宿主传入的 AJ 合同选项，取值见 AJ_WORD_WORKBENCH_HOST_OPTIONS
  placeholderSyntax?: 'dollar' | 'hash'
  headerFooterDropMode?: 'sdt' | 'token'
  blockHeaderFooterSdtInsert?: boolean | string
  stripTransientMetadataOnSave?: boolean
  hiddenMenus?: string[]
  blockedCommands?: Record<string, string>
  features?: Record<string, any>
}

/** mountWorkbench 返回的句柄 */
export interface AjWordWorkbenchHandle {
  save: () => Record<string, any>
  dispose: () => void
  setDatasets: (datasets: AjWordWorkbenchDataset[]) => void
  getActiveRow: () => AjWordActiveRow | null
  setRowLoop: (tableId: string, rowIndex: number, config: AjWordRowLoop | null) => boolean
  getRowLoops: () => Record<string, AjWordRowLoop>
  insertText: (text: string) => boolean
  getBlocked: () => (AjWordWorkbenchBlocked & { at: string })[]
}

/** docs-workbench 入口的运行时模块 */
export interface UniverDocsWorkbenchRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  createEmptyDocument: () => Record<string, any>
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

const TEMPLATE_RESOURCE = 'YUDAO_DOCS_TEMPLATE_RESOURCE'
const TOKEN_RE = /[$#]\{#?([\p{L}\p{N}_.[\]-]+)\}/gu
const RANGE_TYPE_SDT = 2

/**
 * 合同摘要（宿主保存前检查用）：行内占位符、SDT 绑定、明细行、模板元数据的键。
 * SDT 的绑定路径按后端 AjWordSnapshotFiller.sdtBindingPath：bindingPath、dataBinding.xpath、tag 依次取
 */
export const summarizeContract = (snapshot: Record<string, any> | null): AjWordContractSummary => {
  const result: AjWordContractSummary = {
    textTokens: [],
    sdts: [],
    tableRowLoops: {},
    metadataKeys: [],
    hasTemplateResource: false
  }
  if (!snapshot || !snapshot.body) {
    return result
  }
  const bodies: [string, any][] = [['body', snapshot.body]]
  for (const key of ['headers', 'footers']) {
    for (const [id, story] of Object.entries<any>(snapshot[key] || {})) {
      if (story && story.body) {
        bodies.push([key + ':' + id, story.body])
      }
    }
  }
  for (const [where, body] of bodies) {
    for (const match of String(body.dataStream || '').matchAll(TOKEN_RE)) {
      result.textTokens.push({ where, token: match[0] })
    }
    for (const range of body.customRanges || []) {
      if (range.rangeType !== RANGE_TYPE_SDT) {
        continue
      }
      const props = range.properties || {}
      const xpath = props.dataBinding && props.dataBinding.xpath
      result.sdts.push({
        where,
        rangeId: range.rangeId,
        alias: props.alias || '',
        tag: props.tag || '',
        bindingPath: props.bindingPath || '',
        effectivePath: props.bindingPath || xpath || props.tag || '',
        bindBy: props.bindingPath ? 'bindingPath' : xpath ? 'xpath' : props.tag ? 'tag' : ''
      })
    }
  }
  const resource = (snapshot.resources || []).find(
    (item: any) => item && item.name === TEMPLATE_RESOURCE
  )
  result.hasTemplateResource = !!resource
  // 同 yudao-univer 的 readDocTemplateMetadataFromSnapshot：资源的 data 是元数据的 JSON 字符串，解析失败按没有元数据
  let metadata: Record<string, any> = {}
  try {
    const parsed = resource && resource.data ? JSON.parse(resource.data) : null
    if (parsed && typeof parsed === 'object') {
      metadata = parsed
    }
  } catch {
    metadata = {}
  }
  result.metadataKeys = Object.keys(metadata)
  result.tableRowLoops = JSON.parse(JSON.stringify(metadata.tableRowLoops || {}))
  return result
}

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
 * 挂上工作台的样式（带完整性校验），返回释放函数：设计器离开时调用；同时在用的页面共用一份，最后一个释放后移除（引用计数见 document/utils/univer-runtime.ts）
 */
export const attachWordWorkbenchStyle = (): Promise<() => void> =>
  attachUniverEntryStyle(UNIVER_DOCS_WORKBENCH_ENTRY)
