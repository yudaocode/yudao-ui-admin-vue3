import type { PrintContent } from './template-safety'

import { HIPRINT_ENGINE_VERSION } from './manifest'
import { validatePrintContent } from './template-safety'

/**
 * 打印模板 JSON 文件的导出与导入：都在浏览器完成，不上传文件，后端没有模板文件接口。
 * 导出：模板内容外再包一层文件头（文件类型 kind、文件版本、引擎版本、编码、名称），不含任何数据或样例。
 * 导入：选文件 → 解析 JSON → 结构与版本检查（最低安全边界）→ 返回内容与提示，由页面先预览，点保存才入库；不验证文件来源。
 */

export const PRINT_FILE_KIND = 'yudao-print'
export const PRINT_FILE_VERSION = 1

export interface PrintFileMeta {
  code?: string
  name?: string
}

export interface PrintFile extends PrintFileMeta {
  kind: typeof PRINT_FILE_KIND
  fileVersion: number
  engineVersion: string
  exportedAt: string
  content: PrintContent
}

export interface ParsedPrintFile {
  meta: PrintFileMeta
  content: PrintContent
  warnings: string[] // 版本差异等提示，不阻止导入
}

/** 生成导出文件的内容 */
export const buildPrintFile = (content: PrintContent, meta: PrintFileMeta = {}): PrintFile => ({
  kind: PRINT_FILE_KIND,
  fileVersion: PRINT_FILE_VERSION,
  engineVersion: HIPRINT_ENGINE_VERSION,
  exportedAt: new Date().toISOString(),
  code: meta.code,
  name: meta.name,
  content: validatePrintContent(content)
})

/** 导出为 JSON 文件并触发浏览器下载 */
export const downloadPrintFile = (content: PrintContent, meta: PrintFileMeta = {}) => {
  const file = buildPrintFile(content, meta)
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${meta.code || meta.name || 'print'}.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

/**
 * 解析导入的文本：接受本系统导出的文件，也接受只有模板内容（paper、template）的 JSON；
 * 不合法时抛错（结构问题带 JSON 位置），版本差异只提示
 */
export const parsePrintText = (text: string): ParsedPrintFile => {
  let json: any
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('文件不是有效的 JSON')
  }
  if (typeof json !== 'object' || json === null || Array.isArray(json)) {
    throw new Error('文件内容不是打印模板')
  }
  const warnings: string[] = []
  let meta: PrintFileMeta = {}
  let content: unknown = json
  if (json.kind !== undefined) {
    if (json.kind !== PRINT_FILE_KIND) {
      throw new Error(`不是打印模板文件（kind 为 ${json.kind}）`)
    }
    if (json.fileVersion !== PRINT_FILE_VERSION) {
      warnings.push(
        `文件格式版本为 ${json.fileVersion ?? '（缺失）'}，当前为 ${PRINT_FILE_VERSION}`
      )
    }
    if (json.engineVersion !== HIPRINT_ENGINE_VERSION) {
      warnings.push(
        `模板来自打印引擎 ${json.engineVersion || '（未知版本）'}，当前为 ${HIPRINT_ENGINE_VERSION}，请预览确认后再保存`
      )
    }
    meta = {
      code: typeof json.code === 'string' ? json.code : undefined,
      name: typeof json.name === 'string' ? json.name : undefined
    }
    content = json.content
  }
  return {
    meta,
    content: validatePrintContent(content),
    warnings
  }
}

/** 读取用户选的文件并解析 */
export const parsePrintFile = async (file: File): Promise<ParsedPrintFile> =>
  parsePrintText(await file.text())
