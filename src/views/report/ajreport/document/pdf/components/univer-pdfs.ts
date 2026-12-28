/**
 * PDF 报表运行时（通用资源包 @yudaocode/univer-runtime-bundle 的 pdf、pdf-workbench 入口）的类型、AJ 合同选项、加载与快照处理。
 *
 * 两个入口与 sheets、docs 在同一个资源包、同一份清单里，地址同样是 VITE_AJREPORT_UNIVER_BASE_URL；清单、完整性校验、
 * 入口的版本与接口版本校验都由共用的 document/utils/univer-runtime.ts 做，本文件只声明入口接口：
 * 1. 两个入口都导出 RUNTIME、mountPdf 与浏览器编解码 io（接口见 yudao-univer runtime-bundle 的 browser-src/pdf-workbench.ts、pdf-strict-viewer.ts），
 *    设计器用 pdf-workbench 入口的 workbench 模式（组件原生的左栏、画布、右侧属性面板）；
 * 2. 查看器、匿名分享由 io.encodePdf 用中文字体（见 resolveAjPdfFonts）把预览返回的已填快照生成一次 PDF，
 *    pdf 入口的 view 模式（只读，带 pdf.css）显示它，浏览器下载、打印也用这同一份字节；
 * 3. pdf-workbench 的样式只在设计器页面上，离开时释放（同 docs-workbench）；
 * 4. 字段树：宿主按 { code, name, fields: [字段名] } 传给 mountPdf 的 datasets、handle.setDatasets（入口写到 metadata.datasets，不进撤销栈），
 *    组件把「数据集编码.字段」（单值）或数据集编码（明细表）写到元素的 bindingField，同后端 AjPdfSnapshotFiller；保存前去掉（不写进模板），见 stripHostMetadata。
 */
import type { UniverIoCapabilities } from '@/views/report/ajreport/document/utils'

import {
  attachUniverEntryStyle,
  checkUniverEntry,
  getUniverIoCapabilities,
  loadUniverEntry
} from '@/views/report/ajreport/document/utils'

export const PDF_MIME_TYPE = 'application/pdf' // PDF 的文件类型

export const UNIVER_PDF_ENTRY = 'pdf' as const // 查看器入口名
export const UNIVER_PDF_WORKBENCH_ENTRY = 'pdf-workbench' as const // 设计器工作台入口名

/** PDF 快照（yudao-univer 的 IPdfUnitData），宿主只读写 metadata，其余原样保存 */
export type AjPdfSnapshot = Record<string, any>

/** 挂载模式：workbench 设计器、view 只读查看 */
export type AjPdfMountMode = 'workbench' | 'view'

/** 处理方式：browser 由资源包在本地处理，server 由宿主调后端 */
export type AjPdfIoTarget = 'auto' | 'browser' | 'server'

/** 宿主形状的数据集（同 Word 工作台）：入口转成字段树，字段键为「数据集编码.字段」 */
export interface AjPdfHostDataset {
  code: string
  name?: string
  fields: string[]
}

/** mountPdf 的选项（宿主只用到这些） */
export interface AjPdfMountOptions {
  mode?: AjPdfMountMode
  snapshot?: AjPdfSnapshot
  datasets?: AjPdfHostDataset[] // 左栏字段树的数据集
  locale?: 'zh-CN' | 'en-US'
  onSave?: (snapshot: AjPdfSnapshot) => Promise<void> | void // 只在调用 handle.save() 时回调（入口没有保存快捷键）；宿主保存走自己的工具栏，不调用 handle.save()
  onBlocked?: (blocked: { commandId: string; reason: string }) => void // 组件自带的、不在 AJ 合同里的能力被拦截时回调（显示原因）
  onNotice?: (text: string) => void // 需要告知用户的结果（如浏览器解析去掉了脚本、页数变化）
  // ---- 以下为宿主传入的 AJ 合同选项，取值见 buildAjPdfHostOptions ----
  features?: {
    datasetBinding?: boolean
    reportWidgets?: boolean | Record<string, boolean>
    basePdfOverlay?: boolean
  }
  hiddenMenus?: string[]
  blockedCommands?: Record<string, string>
  commandGuard?: (
    info: { id: string; params?: unknown },
    context: { getSnapshot: () => any }
  ) => string | null | undefined
  disallowedInteractionModes?: ('ink' | 'form')[]
  validator?: AjPdfValidator
  browserValidator?: AjPdfValidator
  requireExplicitIoTarget?: boolean
  rejectRotatedOrCroppedBasePdf?: boolean
  flattenBasePdfAcroForm?: boolean
  stripTransientMetadataOnSave?: boolean
  stripSampleDataWhenNoData?: boolean
}

/** 校验函数（通用包 PdfSnapshotValidator）：返回问题列表，空数组为通过 */
export type AjPdfValidator = (
  snapshot: AjPdfSnapshot,
  context: { phase: 'view' | 'export' | 'inspect'; target: 'browser' | 'server' }
) => { code: string; message: string; pageId?: string; elementId?: string }[]

/** mountPdf 返回的句柄（同 runtime-bundle 的 IDesignerHandle） */
export interface AjPdfHandle {
  readonly type: 'pdf'
  readonly unitId: string
  getSnapshot: () => AjPdfSnapshot
  loadSnapshot: (snapshot: AjPdfSnapshot) => Promise<void>
  setMode: (mode: AjPdfMountMode) => Promise<void>
  exportFile: (options?: {
    target?: AjPdfIoTarget
    data?: Record<string, unknown>
  }) => Promise<Uint8Array | string>
  /**
   * 组件原生的导入是「原位换底图」（保留已有元素，解析失败时退回 A4 空白页），与服务端导入的干净快照不一致，
   * 设计器不用它，浏览器导入改走 runtime.io.decodePdf + buildImportedSnapshot
   */
  importFile: (file: File, options?: { target?: AjPdfIoTarget }) => Promise<AjPdfSnapshot>
  setDatasets: (datasets: AjPdfHostDataset[]) => void | Promise<void> // 更新左栏字段树：入口只改 metadata.datasets，不进撤销栈（pdfs.mutation.update-unit-props）
  save: () => Promise<void>
  dispose: () => void
}

/** 浏览器严格解析的结果（io.decodePdf）：只有底图与页尺寸，不含元素 */
export interface AjPdfDecodeResult {
  outcome: {
    sourceDocumentRef: {
      id?: string
      fileName?: string
      mimeType: string
      dataUri: string
      pageCount?: number
    }
    pageSizes: { width: number; height: number; preset?: string }[]
  }
  warnings: string[]
}

/** pdf 入口只读查看（view 模式）的选项：显示浏览器生成的 PDF */
export interface AjPdfViewOptions {
  mode: 'view'
  pdf: Blob | Uint8Array | string // 要显示的 PDF（PDF 二进制，或不带 data: 前缀的 base64）
}

/** 浏览器渲染的结构化告警（资源包的 IPdfRenderWarning） */
export interface AjPdfRenderWarning {
  code: 'FONT_FALLBACK_ACTIVATED' | 'MISSING_GLYPH' | 'TABLE_OVERFLOW' | string
  message: string
  pageId?: string
  elementId?: string
  details?: Record<string, unknown>
}

/** 宿主提供的 TrueType 字体（资源包的 IPdfFontSource）：字节或地址，地址可带完整性摘要 */
export interface AjPdfFontSource {
  family?: string
  weight?: 'normal' | 'bold'
  bytes?: Uint8Array
  url?: string
  integrity?: string
}

/** 浏览器渲染选项（资源包的 IPdfBrowserRenderOptions，宿主只用到这些）：io.encodePdf 的 render */
export interface AjPdfRenderOptions {
  cjkTextMode?: 'raster-hd' | 'cid-vector' | 'subset-ttf'
  fonts?: AjPdfFontSource[]
  fallback?: 'error' | 'raster-hd' | 'cid-vector'
  missingGlyph?: 'error' | 'warn'
  onWarning?: (warning: AjPdfRenderWarning) => void
  tablePagination?: 'auto' | 'none'
  repeatHeader?: boolean
}

/** pdf 入口只读查看返回的句柄（宿主只用到这些） */
export interface AjPdfViewHandle {
  getPageCount: () => number
  dispose: () => void | Promise<void>
}

/** pdf、pdf-workbench 入口的运行时模块 */
export interface UniverPdfRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  mountPdf: {
    (container: HTMLElement, options: AjPdfViewOptions): Promise<AjPdfViewHandle>
    (container: HTMLElement, options?: AjPdfMountOptions): AjPdfHandle | Promise<AjPdfHandle>
  }
  /**
   * 浏览器编解码（两个入口都导出）：宿主按 AJ_PDF_DECODE_OPTIONS、AJ_PDF_ENCODE_OPTIONS 传入 AJ 合同；
   * decodePdf 对非 PDF、损坏、加密、页面带旋转、裁剪框或页面框原点不是 (0, 0) 的文件直接报错，去掉脚本等活动内容并在 warnings 里列出，不会像组件原生导入那样退回 A4；
   * encodePdf 按 AJ 合同生成 PDF，范围外的内容（如表格）整体报错，不静默跳过
   */
  io: {
    decodePdf: (
      input: Uint8Array | File,
      fileName?: string,
      options?: { rejectRotatedOrCroppedPages?: boolean; flattenAcroForm?: boolean }
    ) => Promise<AjPdfDecodeResult>
    encodePdf: (
      snapshot: AjPdfSnapshot,
      options?: {
        validator?: AjPdfValidator
        stripSampleDataWhenNoData?: boolean
        render?: AjPdfRenderOptions // 浏览器渲染选项：宿主字体、表格分页
      }
    ) => Promise<Uint8Array>
    calculateTableRowCapacity?: (...args: unknown[]) => unknown // 表格单页可容纳的行数：严格浏览器生成（表格分页）的能力
    /**
     * 独立开放许可字库包 @yudaocode/univer-pdf-fonts 的字体条目：纯函数，只生成地址与完整性摘要，
     * 生成 PDF 时才由资源包下载；默认只要常规体
     */
    createCjkFontSources?: (options?: {
      weights?: 'normal' | 'bold' | 'both' | ('normal' | 'bold')[]
    }) => AjPdfFontSource[]
  }
}

// ========== AJ 合同（宿主侧，挂载、编解码时传入） ==========

export const AJ_PDF_SCOPE = {
  elementTypes: ['text', 'image', 'shape', 'line', 'ellipse'],
  shapeTypes: ['rect', 'line', 'ellipse']
} // AJ PDF 合同范围：浏览器能生成的元素类型与图形类型

export const AJ_PDF_DESIGN_SCOPE = {
  elementTypes: [...AJ_PDF_SCOPE.elementTypes, 'table'],
  shapeTypes: AJ_PDF_SCOPE.shapeTypes
} // 设计器的设计范围：浏览器范围另开放后端已支持的单页表格

type AjPdfScope = { elementTypes: string[]; shapeTypes: string[] }

const ELEMENT_LABELS: Record<string, string> = {
  text: '文本',
  list: '列表',
  image: '图片',
  svg: 'SVG',
  table: '表格',
  qrcode: '二维码',
  barcode: '条码',
  shape: '图形',
  line: '直线',
  ellipse: '椭圆',
  polygon: '多边形',
  stamp: '印章',
  ink: '手写笔迹',
  checkbox: '复选框',
  radioGroup: '单选组',
  select: '下拉框',
  annotation: '审阅批注',
  redaction: '脱敏涂黑'
}

/** 元素类型的显示名，未登记的类型原样返回 */
const describeElement = (type: string) => ELEMENT_LABELS[type] || String(type)

const UNSUPPORTED_METADATA: Record<string, string> = {
  watermarkText: '防伪水印',
  excludeBasePdfOnExport: '导出时去掉底图',
  startPageNumber: '起始页码',
  bookmarks: '书签',
  batesConfig: 'Bates 编号',
  nativeTextSpansByPage: '底图原生文字编辑'
} // 合同外的模板元数据：组件能设置，但 AJ 后端不处理

const PDF_DATA_URI_PREFIX = 'data:application/pdf;base64,'
const IMAGE_DATA_URI_RE = /^data:image\/(png|jpe?g);base64,/i

/** 元素与页面没有交集：导出时不会出现在纸面上 */
const isOutsidePage = (element: any, size: any) => {
  const t = element?.transform
  if (!t || !size) {
    return false
  }
  return (
    t.left >= size.width || t.top >= size.height || t.left + t.width <= 0 || t.top + t.height <= 0
  )
}

/**
 * 按 AJ 合同检查快照，逐条列出范围外的内容（纯函数，不改快照）。
 * scopeLabel 是提示里范围的名称
 */
export const createAjPdfValidator =
  (scope: AjPdfScope, scopeLabel = 'AJ PDF 合同'): AjPdfValidator =>
  (snapshot) => {
    const problems: { code: string; message: string; pageId?: string; elementId?: string }[] = []
    const add = (code: string, message: string, extra?: { pageId?: string; elementId?: string }) =>
      problems.push({ code, message, ...(extra || {}) })
    const doc = snapshot.document
    const ref = snapshot.sourceDocumentRef
    let basePdfPageCount = 0
    if (ref) {
      if (!ref.dataUri) {
        add('BASE_PDF_MISSING', '底图没有内容（sourceDocumentRef.dataUri 为空）')
      } else if (!ref.dataUri.startsWith(PDF_DATA_URI_PREFIX)) {
        add('BASE_PDF_EXTERNAL', '底图必须内嵌为 data:application/pdf;base64，不支持外部地址')
      }
      basePdfPageCount = Number(ref.pageCount) || 0
    }
    doc.pageOrder.forEach((pageId: string, index: number) => {
      const page = doc.pages[pageId]
      const label = `第 ${index + 1} 页`
      if (page.sourcePageNumber != null) {
        if (!ref) {
          add('BASE_PDF_PAGE', `${label}引用了底图第 ${page.sourcePageNumber} 页，但模板没有底图`, {
            pageId
          })
        } else if (basePdfPageCount && page.sourcePageNumber > basePdfPageCount) {
          add(
            'BASE_PDF_PAGE',
            `${label}引用了底图第 ${page.sourcePageNumber} 页，底图只有 ${basePdfPageCount} 页`,
            { pageId }
          )
        }
      }
      if (page.rotation) {
        add('PAGE_ROTATION', `${label}设置了旋转 ${page.rotation}°，不在 AJ PDF 合同里`, { pageId })
      }
      if (page.cropBox) {
        add('PAGE_CROP_BOX', `${label}设置了裁剪框，不在 AJ PDF 合同里`, { pageId })
      }
      const elements: Record<string, any> = snapshot.editState?.elementsByPage?.[pageId] || {}
      const size = page.pageSize || doc.pageSize
      for (const [elementId, element] of Object.entries(elements)) {
        const where = { pageId, elementId }
        const name = `${label}的${describeElement(element.type)}「${element.name || elementId}」`
        if (!element.hidden && isOutsidePage(element, size)) {
          add(
            'ELEMENT_OUT_OF_PAGE',
            `${name}：整个在页面之外（页面 ${Math.round(size.width)}×${Math.round(size.height)} pt），不会输出`,
            where
          )
        }
        if (!scope.elementTypes.includes(element.type)) {
          add('ELEMENT_TYPE', `${name}：${describeElement(element.type)}不在${scopeLabel}里`, where)
          continue
        }
        if (element.type === 'shape' && !scope.shapeTypes.includes(element.shapeType || 'rect')) {
          add('SHAPE_TYPE', `${name}：形状 ${element.shapeType} 不在${scopeLabel}里`, where)
        }
        if (element.type === 'image') {
          let src = element.src || ''
          if (element.resourceId) {
            const binding = snapshot.resourceBindings?.[element.resourceId]
            if (!binding) {
              add('IMAGE_RESOURCE', `${name}：引用的资源 ${element.resourceId} 不存在`, where)
            } else {
              src = binding.dataUri || ''
            }
          }
          if (src && !IMAGE_DATA_URI_RE.test(src)) {
            add(
              'IMAGE_SOURCE',
              `${name}：图片必须内嵌为 PNG 或 JPEG（data URI），不支持外部地址、SVG、WebP、GIF`,
              where
            )
          } else if (!src && !element.bindingField) {
            add('IMAGE_EMPTY', `${name}：没有图片内容，也没有绑定字段`, where)
          }
        }
        if (
          element.type === 'text' &&
          Array.isArray(element.richSpans) &&
          element.richSpans.length
        ) {
          add('TEXT_FEATURE', `${name}：富文本片段（richSpans）不在 AJ PDF 合同里`, where)
        }
        if (element.type === 'text' && Number(element.columns) > 1) {
          add(
            'TEXT_FEATURE',
            `${name}：多栏文本（columns=${element.columns}）不在 AJ PDF 合同里`,
            where
          )
        }
        if (element.type === 'table' && (element.showPageSubtotal || element.showGrandTotal)) {
          add('TABLE_FEATURE', `${name}：表格的页小计、总计不在 AJ PDF 合同里`, where)
        }
        if (element.linkUrl || element.linkPageIndex != null) {
          add('ELEMENT_LINK', `${name}：设置了链接，导出的 PDF 不保留链接等活动内容`, where)
        }
      }
    })
    for (const [key, label] of Object.entries(UNSUPPORTED_METADATA)) {
      const value = snapshot.metadata?.[key]
      if (value === undefined || value === null || value === false || value === '') {
        continue
      }
      if (typeof value === 'object' && !Array.isArray(value) && !Object.keys(value).length) {
        continue
      }
      if (Array.isArray(value) && !value.length) {
        continue
      }
      add('METADATA', `模板设置了${label}（metadata.${key}），不在 AJ PDF 合同里`)
    }
    if (Object.keys(snapshot.editState?.nativeTextSpansByPage || {}).length) {
      add(
        'METADATA',
        '模板带有底图原生文字编辑（editState.nativeTextSpansByPage），不在 AJ PDF 合同里'
      )
    }
    if (snapshot.editState?.suppressedSourceIds?.length) {
      add('METADATA', '模板隐藏了底图原生文字（editState.suppressedSourceIds），不在 AJ PDF 合同里')
    }
    return problems
  }

/** 浏览器生成范围的校验：浏览器导出（io.encodePdf）、浏览器预览、inspect().browserProblems */
export const ajPdfBrowserValidator = createAjPdfValidator(AJ_PDF_SCOPE, '浏览器生成范围')

export const AJ_PDF_BLOCKED_COMMANDS: Record<string, string> = {
  'pdfs-ui.operation.upload-base-pdf':
    '组件自带的导入不能选择处理方式；请用顶部「导入PDF」（按次选择服务端或浏览器）',
  'pdfs-ui.operation.open-preview':
    '组件自带的预览、JSON 交换在浏览器填数或整体改写模板；请用顶部「预览」，导出在预览里',
  'pdfs-ui.operation.save-to-host': '保存请用顶部「保存」（带 AJ 的版本号）',
  'pdfs.command.replace-snapshot':
    '整体替换模板（AI 生成、JSON 应用）会覆盖整个模板，不在 AJ PDF 合同里',
  'pdfs.command.save-version': '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，工作台不开放',
  'pdfs.command.restore-version': '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，工作台不开放',
  'pdfs.command.set-bates-config': 'Bates 编号不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.set-bookmarks': '书签不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.set-native-text-spans': '底图原生文字编辑不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.replace-native-text': '底图原生文字编辑不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.set-page-crop-box': '页面裁剪不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.rotate-page': '页面旋转不在 AJ PDF 合同里，服务端导出不处理'
} // 工作台里不开放的组件能力：命令编号 → 原因（blockedCommands）

/** 元素（形状再看形状类型）是否在当前范围内允许 */
const isAllowedElement = (scope: AjPdfScope, type: string, shapeType?: string) =>
  scope.elementTypes.includes(type) &&
  (type !== 'shape' || scope.shapeTypes.includes(shapeType || 'rect'))

/** 动态命令检查（commandGuard）：命令越出合同时返回原因 */
export const createAjPdfCommandGuard =
  (scope: AjPdfScope): NonNullable<AjPdfMountOptions['commandGuard']> =>
  (info, context) => {
    const params: any = info.params || {}
    switch (info.id) {
      case 'pdfs.command.add-element': {
        const type = params.elementType || params.element?.type || 'text'
        const shapeType = params.element?.shapeType
        if (isAllowedElement(scope, type, shapeType)) {
          return ''
        }
        return `${describeElement(type)}${type === 'shape' && shapeType ? '（' + shapeType + '）' : ''}不在 AJ PDF 合同里，服务端导出不处理`
      }
      case 'pdfs.command.update-elements': {
        const linked = (params.updates || []).some((item: any) => {
          const value = item.patch || item.element || {}
          return (
            !!value.linkUrl || (value.linkPageIndex !== undefined && value.linkPageIndex !== null)
          )
        })
        return linked ? '元素链接是 PDF 活动内容，AJ PDF 合同不保留' : ''
      }
      case 'pdfs-ui.operation.set-interaction-mode':
        return params.mode === 'ink' || params.mode === 'form'
          ? '手写笔迹、表单填写模式不在 AJ PDF 合同里'
          : ''
      case 'pdfs.command.find-and-replace-text': {
        if (params.includeNativeText === false) {
          return ''
        }
        const spans = context.getSnapshot()?.editState?.nativeTextSpansByPage
        return spans && Object.keys(spans).length
          ? '替换底图原生文字不在 AJ PDF 合同里；请取消「包含底图文字」后再替换'
          : ''
      }
      default:
        return ''
    }
  }

const INSERT_MENUS: Record<string, [string, string?]> = {
  'pdfs-ui.menu.insert-text': ['text'],
  'pdfs-ui.menu.start-insert-text': ['text'],
  'pdfs-ui.menu.insert-paragraph': ['text'],
  'pdfs-ui.menu.insert-list': ['list'],
  'pdfs-ui.menu.insert-divider': ['shape', 'line'],
  'pdfs-ui.menu.insert-image': ['image'],
  'pdfs-ui.menu.insert-image-2': ['image'],
  'pdfs-ui.menu.insert-table': ['table'],
  'pdfs-ui.menu.insert-table-2': ['table'],
  'pdfs-ui.menu.insert-static-table': ['table'],
  'pdfs-ui.menu.insert-qrcode': ['qrcode'],
  'pdfs-ui.menu.insert-qrcode-2': ['qrcode'],
  'pdfs-ui.menu.insert-barcode': ['barcode'],
  'pdfs-ui.menu.insert-barcode-2': ['barcode'],
  'pdfs-ui.menu.insert-shape': ['shape', 'rect'],
  'pdfs-ui.menu.insert-stamp': ['stamp'],
  'pdfs-ui.menu.insert-stamp-2': ['stamp']
} // 插入类菜单 → [元素类型, 形状]：不在范围内的隐藏

const ALWAYS_HIDDEN_MENUS = [
  'pdfs-ui.operation.upload-base-pdf',
  'pdfs-ui.operation.open-preview',
  'pdfs-ui.menu.open-json',
  'pdfs-ui.menu.mode-ink',
  'pdfs-ui.menu.annotate-highlight',
  'pdfs-ui.menu.annotate-underline',
  'pdfs-ui.menu.annotate-strike',
  'pdfs-ui.menu.annotate-stamp'
] // 始终隐藏的组件菜单：导入、预览、JSON 交换、手写笔迹与批注

/** mountPdf 的 AJ 宿主选项：界面裁剪、菜单与命令限制、校验、导入导出必须显式指定 target、保存剥离临时元数据 */
export const buildAjPdfHostOptions = (
  scope: AjPdfScope = AJ_PDF_DESIGN_SCOPE
): Partial<AjPdfMountOptions> => ({
  features: {
    datasetBinding: true,
    reportWidgets: {
      qrcode: scope.elementTypes.includes('qrcode'),
      barcode: scope.elementTypes.includes('barcode'),
      dynamicTable: scope.elementTypes.includes('table')
    },
    // 组件自带的底图上传、移除按钮：导入只走宿主按钮
    basePdfOverlay: false
  },
  hiddenMenus: [
    ...ALWAYS_HIDDEN_MENUS,
    ...Object.entries(INSERT_MENUS)
      .filter(([, [type, shapeType]]) => !isAllowedElement(scope, type, shapeType))
      .map(([id]) => id)
  ],
  blockedCommands: AJ_PDF_BLOCKED_COMMANDS,
  commandGuard: createAjPdfCommandGuard(scope),
  disallowedInteractionModes: ['ink', 'form'],
  validator: createAjPdfValidator(scope),
  browserValidator: ajPdfBrowserValidator,
  // 导入、导出必须显式指定 target，不自动选择
  requireExplicitIoTarget: true,
  rejectRotatedOrCroppedBasePdf: true,
  flattenBasePdfAcroForm: true,
  // 字段树、示例数据不写进模板；不传 data 时不用快照里的示例数据填数
  stripTransientMetadataOnSave: true,
  stripSampleDataWhenNoData: true
})

/**
 * 浏览器严格解析 PDF 的选项（io.decodePdf 的第三个参数）：拒绝旋转、裁剪、页面框原点不是 (0, 0) 的页面，
 * 表单域固化进底图（固化失败报 PDF_FORM_FLATTEN）
 */
export const AJ_PDF_DECODE_OPTIONS = { rejectRotatedOrCroppedPages: true, flattenAcroForm: true }

export const AJ_PDF_ENCODE_OPTIONS = {
  validator: ajPdfBrowserValidator,
  stripSampleDataWhenNoData: true
} // 浏览器生成 PDF 的选项（io.encodePdf 的第二个参数）：限定在浏览器生成范围

// ========== 浏览器生成 PDF ==========

/** 中文字体地址：可选配置 VITE_AJREPORT_PDF_FONT_URL（见 .env），为空时用资源包的默认字库 */
export const getAjPdfBrowserFontUrl = (): string =>
  (import.meta.env.VITE_AJREPORT_PDF_FONT_URL || '').trim()

/** 浏览器生成 PDF 的范围：同设计范围（表格按资源包自动分页、续页重复表头；页小计、总计不开放） */
export const ajPdfBrowserRenderValidator = createAjPdfValidator(
  AJ_PDF_DESIGN_SCOPE,
  '浏览器生成范围'
)

let fontLoading: Promise<Uint8Array> | null = null // 字体字节：同一页面只下载一次；失败后清掉，下次预览重试

/** 下载配置地址上的中文 TrueType 字体（不带登录凭据）；地址无效、下载失败或内容为空时报错 */
export const loadAjPdfFontBytes = (): Promise<Uint8Array> => {
  const url = getAjPdfBrowserFontUrl()
  if (!fontLoading) {
    fontLoading = (async () => {
      let href: string
      try {
        href = new URL(url, window.location.href).href
      } catch {
        throw new Error(`中文字体地址无效（${url}）`)
      }
      let response: Response
      try {
        response = await fetch(href, { credentials: 'omit' })
      } catch (error) {
        throw new Error(`中文字体下载失败（${url}）：${(error as Error).message}`)
      }
      if (!response.ok) {
        throw new Error(`中文字体下载失败（${url}）：HTTP ${response.status}`)
      }
      const bytes = new Uint8Array(await response.arrayBuffer())
      if (!bytes.length) {
        throw new Error(`中文字体是空文件（${url}）`)
      }
      return bytes
    })()
    fontLoading.catch(() => {
      fontLoading = null
    })
  }
  return fontLoading
}

/**
 * 中文字体（交给 render.fonts；显式字体时资源包不读快照自带的字体，不可用、缺字都报错）：
 * 1. 配置了 VITE_AJREPORT_PDF_FONT_URL 时只用它，不带凭据下载后交字节；
 * 2. 否则用资源包 io.createCjkFontSources 的默认字库（固定版本、带完整性摘要，由资源包下载、校验）。
 *    只要常规体，粗体由资源包描边模拟
 *
 * @return fonts 交给 render.fonts；label 是字体来源，用于提示
 */
export const resolveAjPdfFonts = async (
  runtime: UniverPdfRuntime
): Promise<{ fonts: AjPdfFontSource[]; label: string }> => {
  const url = getAjPdfBrowserFontUrl()
  if (url) {
    const bytes = await loadAjPdfFontBytes()
    return {
      fonts: [{ family: 'AJ PDF 中文字体', weight: 'normal', bytes }],
      label: `配置的中文字体 ${url}`
    }
  }
  // 入口能力已由 loadAjPdfBrowserRuntime 校验
  const fonts = runtime.io.createCjkFontSources!()
  if (!fonts?.length || fonts.some((font) => !font.url)) {
    throw new Error('资源包的默认字库没有返回字体地址')
  }
  return {
    fonts,
    label: `默认字库 ${fonts.map((font) => font.url).join('、')}`
  }
}

/**
 * 渲染选项：嵌入字体子集（subset-ttf），字体不可用、缺字都报错（fallback、missingGlyph 都是 error）；
 * 表格超出元素高度时自动分页、续页重复表头
 */
export const buildAjPdfRenderOptions = (
  fonts: AjPdfFontSource[],
  onWarning: (warning: AjPdfRenderWarning) => void
): AjPdfRenderOptions => ({
  cjkTextMode: 'subset-ttf',
  fonts,
  fallback: 'error',
  missingGlyph: 'error',
  onWarning,
  tablePagination: 'auto',
  repeatHeader: true
})

/** 生成失败的说明：字体不可用、缺字（资源包的 PdfRenderError）标明原因，其余原样 */
export const describeAjPdfRenderError = (error: any): string => {
  const message = error?.message || String(error)
  if (error?.code === 'FONT_UNAVAILABLE') {
    return `中文字体不可用（下载失败、校验不符、损坏或不是 TrueType 字体）：${message}`
  }
  if (error?.code === 'MISSING_GLYPH') {
    return `中文字体缺少文档要用的字：${message}`
  }
  return message
}

/**
 * 加载查看入口用于生成 PDF（同一页面只加载一次，失败可重试）。入口须有 io.encodePdf、io.createCjkFontSources、
 * io.calculateTableRowCapacity，缺任一项即报错：自配字体时也不能用只带旧 encodePdf 的资源包
 */
export const loadAjPdfBrowserRuntime = async (): Promise<UniverPdfRuntime> => {
  const runtime = await loadUniverPdfRuntime()
  const io = runtime.io
  if (
    typeof io?.encodePdf !== 'function' ||
    typeof io.createCjkFontSources !== 'function' ||
    typeof io.calculateTableRowCapacity !== 'function'
  ) {
    throw new Error('资源包的 PDF 入口不支持严格浏览器生成')
  }
  return runtime
}

/** 是否 PDF 运行时入口 */
const isPdfRuntime = (runtime: any) => typeof runtime.mountPdf === 'function' && !!runtime.io

/** 加载查看入口（不挂样式）；同一页面只加载一次 */
export const loadUniverPdfRuntime = (): Promise<UniverPdfRuntime> =>
  loadUniverEntry<UniverPdfRuntime>(UNIVER_PDF_ENTRY, isPdfRuntime, { withStyle: false })

/** 加载查看入口并挂上它的样式（只读查看器用，样式一直保留，同 sheets、docs）；与上面共用同一次加载 */
export const loadUniverPdfView = (): Promise<UniverPdfRuntime> =>
  loadUniverEntry<UniverPdfRuntime>(UNIVER_PDF_ENTRY, isPdfRuntime)

/** 加载设计器工作台入口（不挂样式，样式见 attachPdfWorkbenchStyle）；并发调用共用同一次加载 */
export const loadUniverPdfWorkbench = (): Promise<UniverPdfRuntime> =>
  loadUniverEntry<UniverPdfRuntime>(UNIVER_PDF_WORKBENCH_ENTRY, isPdfRuntime, {
    withStyle: false
  })

/** 资源包里有没有接口版本一致的工作台入口；不能用（含没有配置资源地址、清单读不到）时返回原因 */
export const checkPdfWorkbench = (): Promise<{ available: boolean; reason: string }> =>
  checkUniverEntry(UNIVER_PDF_WORKBENCH_ENTRY)

/** 挂上工作台样式，返回释放函数：设计器离开时调用（引用计数见 document/utils/univer-runtime.ts） */
export const attachPdfWorkbenchStyle = (): Promise<() => void> =>
  attachUniverEntryStyle(UNIVER_PDF_WORKBENCH_ENTRY)

/** 入口声明的浏览器处理能力；未声明时只有服务端 */
export const getPdfIoCapabilities = (
  entry: typeof UNIVER_PDF_ENTRY | typeof UNIVER_PDF_WORKBENCH_ENTRY
): Promise<UniverIoCapabilities> => getUniverIoCapabilities(entry)

/** 解析 PDF 快照（JSON 字符串）；空内容返回 null，不是 PDF 快照时抛错 */
export const parsePdfSnapshot = (content?: string | null): AjPdfSnapshot | null => {
  if (!content) {
    return null
  }
  const snapshot = JSON.parse(content)
  if (
    !snapshot ||
    typeof snapshot !== 'object' ||
    snapshot.schema !== 'univer-pdf-unit' ||
    !snapshot.document
  ) {
    throw new Error('报表内容不是 PDF 报表快照')
  }
  return snapshot
}

export const AJ_PDF_CONTENT_MAX_BYTES = 16777215 // 报表内容（content 列 mediumtext）的上限：JSON 的 UTF-8 字节数

/** 快照的 JSON 超过 content 列上限时报错（浏览器导入替换当前内容前检查；服务端导入由后端校验） */
export const assertContentSize = (snapshot: AjPdfSnapshot) => {
  const size = new TextEncoder().encode(JSON.stringify(snapshot)).length
  if (size > AJ_PDF_CONTENT_MAX_BYTES) {
    throw new Error(
      `导入后的内容有 ${size} 字节，超过报表内容上限 ${AJ_PDF_CONTENT_MAX_BYTES} 字节，无法保存`
    )
  }
}

/** 短随机编号，形如 pdf-xxxxxxxx */
const randomId = (prefix: string) => {
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  return prefix + '-' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * 浏览器导入的干净快照：与后端 /report/aj/document/import（type 为 pdf）的结果同形（见 pdf-backend/contract.md §3.4），
 * 只有底图、页数与页尺寸，没有元素、资源与 metadata，替换整个模板；两种导入的结果一致
 */
export const buildImportedSnapshot = (
  decoded: AjPdfDecodeResult,
  fileName: string
): AjPdfSnapshot => {
  const { sourceDocumentRef, pageSizes } = decoded.outcome
  if (
    !sourceDocumentRef?.dataUri?.startsWith('data:application/pdf;base64,') ||
    !pageSizes?.length
  ) {
    throw new Error('浏览器解析结果没有底图或页面')
  }
  const pages: Record<string, any> = {}
  const pageOrder: string[] = []
  pageSizes.forEach((size, index) => {
    const id = randomId('page')
    pageOrder.push(id)
    pages[id] = {
      id,
      title: 'Page ' + (index + 1),
      sourcePageNumber: index + 1,
      pageSize: { width: size.width, height: size.height, preset: size.preset || 'CUSTOM' },
      backgroundColor: '#ffffff'
    }
  })
  return {
    schema: 'univer-pdf-unit',
    schemaVersion: 1,
    id: randomId('pdf'),
    rev: 1,
    name: fileName.replace(/\.pdf$/i, ''),
    sourceDocumentRef: {
      ...sourceDocumentRef,
      id: sourceDocumentRef.id || randomId('src'),
      fileName: sourceDocumentRef.fileName || fileName,
      pageCount: pageSizes.length
    },
    document: { pageSize: { ...pages[pageOrder[0]].pageSize }, pages, pageOrder },
    editState: {
      elementsByPage: Object.fromEntries(pageOrder.map((id) => [id, {}])),
      elementOrderByPage: Object.fromEntries(pageOrder.map((id) => [id, []]))
    },
    resourceBindings: {},
    metadata: {}
  }
}

const HOST_METADATA_KEYS = ['datasets', 'sampleData'] as const // 宿主注入到 metadata 的键：字段树、示例数据，不属于模板

/** 记下快照自带（不是宿主注入）的 metadata.datasets、sampleData，保存时还原 */
export const pickBaselineMetadata = (snapshot: AjPdfSnapshot | null): Record<string, unknown> => {
  const baseline: Record<string, unknown> = {}
  for (const key of HOST_METADATA_KEYS) {
    if (snapshot?.metadata && key in snapshot.metadata) {
      baseline[key] = snapshot.metadata[key]
    }
  }
  return baseline
}

/**
 * 保存前去掉宿主注入的字段树、示例数据（还原快照自带的值）；metadata 因此变空时一并去掉
 */
export const stripHostMetadata = (
  snapshot: AjPdfSnapshot,
  baseline: Record<string, unknown>
): AjPdfSnapshot => {
  if (!snapshot.metadata) {
    return snapshot
  }
  const metadata: Record<string, unknown> = { ...snapshot.metadata }
  for (const key of HOST_METADATA_KEYS) {
    if (key in baseline) {
      metadata[key] = baseline[key]
    } else {
      delete metadata[key]
    }
  }
  const { metadata: _ignored, ...rest } = snapshot
  return Object.keys(metadata).length ? { ...rest, metadata } : rest
}

/** PDF 字节转 Blob：开头不是 %PDF- 时报错（如接口报错的 JSON），不当作 PDF 显示或下载 */
export const toPdfBlob = (bytes: Uint8Array, what: string): Blob => {
  const header = String.fromCharCode(...bytes.subarray(0, 5))
  if (header !== '%PDF-') {
    throw new Error(`${what}不是 PDF 文件`)
  }
  return new Blob([bytes as BlobPart], { type: PDF_MIME_TYPE })
}
