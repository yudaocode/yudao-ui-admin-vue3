/**
 * Word 文档运行时（资源包的 docs 入口）的类型与加载：资源地址、清单校验、完整性校验与 Excel 共用一个加载器（见 excel/components/univerRuntime.ts），
 * 本文件只声明 docs 入口的接口。接口说明见资源包 src/docs.js 的 mountDocument 注释。
 */
import { loadUniverEntry } from '../../excel/components/univer-runtime'

/** 明细行无数据时的处理，同 yudao-univer 的 DocEmptyRowStrategy、后端 AjWordSnapshotFiller */
export type AjWordEmptyStrategy = 'keep-blank' | 'remove' | 'placeholder'

/** 明细行配置（模板元数据 tableRowLoops 的一项，键为「表格编号:行号」） */
export interface AjWordRowLoop {
  tableId?: string
  rowIndex?: number
  listKey: string // 数据集编码：按它的每行数据复制该行
  repeatHeaderRow?: boolean // 第一行作为跨页重复的表头（w:tblHeader），默认是
  emptyStrategy?: AjWordEmptyStrategy // 没有数据时：keep-blank 留空行（默认）、remove 删除该行、placeholder 第一格写提示文字
  emptyPlaceholderText?: string
}

/** 光标所在的正文表格行 */
export interface AjWordActiveRow {
  tableId: string
  rowIndex: number
  rowCount: number
  text: string // 各单元格的文字，用 Tab 分隔
  setCodes: string[] // 行内 #{数据集.字段} 引用的数据集编码
  loop: AjWordRowLoop | null
}

/** 光标、选区变化 */
export interface AjWordSelection {
  segmentId: string // 页眉、页脚的编号；正文为空
  offset: number
  row: AjWordActiveRow | null
}

/** mountDocument 的选项 */
export interface UniverDocMountOptions {
  mode?: 'edit' | 'view' // edit 设计器；view 只读查看服务端填好数据的文档快照
  onSelection?: (selection: AjWordSelection) => void // 光标、选区变化（设计器）
}

/** mountDocument 返回的句柄 */
export interface UniverDocHandle {
  save: () => Record<string, any> // 当前文档快照（设计器保存用）
  dispose: () => void
  insertText: (text: string) => boolean
  getActiveRow: () => AjWordActiveRow | null
  setRowLoop: (tableId: string, rowIndex: number, config: AjWordRowLoop | null) => boolean
  getRowLoops: () => Record<string, AjWordRowLoop>
}

/** 浏览器 DOCX 导入的丢失项，同 yudao-univer 的 IDocImportWarning */
export interface AjWordBrowserImportWarning {
  code: string
  message: string
  count?: number
}

/** docs 入口的运行时模块 */
export interface UniverDocsRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  createEmptyDocument: () => Record<string, any>
  mountDocument: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: UniverDocMountOptions
  ) => Promise<UniverDocHandle>
  /** 浏览器编解码：查看器「浏览器处理」导出只编码当前预览快照；设计器用 decodeDocx 导入 */
  io: {
    encodeDocx: (snapshot: Record<string, any>) => Uint8Array<ArrayBuffer>
    decodeDocx: (
      bytes: Uint8Array,
      name?: string
    ) => Promise<{ snapshot: Record<string, any>; warnings: AjWordBrowserImportWarning[] }>
    inspectDocx: (snapshot: Record<string, any>) => {
      tableCount: number
      imageCount: number
      headerCount: number
      footerCount: number
      snapshotByteSize: number
      warnings: string[]
    }
  }
}

/** 加载 Word 的 docs 入口；同一页面只加载一次 */
export const loadUniverDocsRuntime = (): Promise<UniverDocsRuntime> =>
  loadUniverEntry<UniverDocsRuntime>(
    'docs',
    (runtime) => typeof runtime.mountDocument === 'function' && !!runtime.io
  )

/** 解析文档快照（JSON 字符串）；空内容返回 null，不是文档快照时抛错 */
export const parseDocSnapshot = (content?: string | null): Record<string, any> | null => {
  if (!content) {
    return null
  }
  const snapshot = JSON.parse(content)
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.body) {
    throw new Error('报表内容不是 Word 文档快照')
  }
  return snapshot
}

export const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document' // docx 的文件类型
