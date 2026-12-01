import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** PDF 套打报表（同后端 AjPdfRespVO）：详情是模板，预览是服务端填好数据的结果 */
export interface AjPdfVO {
  id?: number
  reportId?: number // 报表编号，取自报表目录；还没保存过内容时也返回，保存时带回
  reportName?: string
  reportCode: string
  reportType?: string
  setCodes?: string[] // 数据集编码
  setParam?: string // 数据集查询参数，JSON 字符串：{ 数据集编码: { 参数名: 值 } }；预览返回本次实际使用的参数
  content?: string // yudao-univer PDF 快照（IPdfUnitData）的 JSON 字符串；预览时是填好数据的快照
  pdfData?: string // 仅预览：服务端同次生成的 PDF（base64，不带 data: 前缀，不入库），查看器直接显示
  version?: number // 版本号：设计器保存时带回
  createTime?: Date
  updateTime?: Date
}

/** 保存 PDF 套打报表请求（按 reportCode 新增或更新） */
export interface AjPdfSaveReqVO {
  reportId: number // 报表编号，取自详情：报表删除后同编码重建时，旧设计器的保存被拒绝
  reportCode: string
  setCodes: string[] // 数据集编码：非空白、首尾无空白、不含逗号，拼接后 ≤ 255 字符
  setParam: string // JSON 字符串，≤ 1024 字符
  content: string // PDF 快照的 JSON 字符串
  version?: number | null // 版本号：首次保存为空，之后带回详情或上次保存返回的版本号
}

/** 预览、导出请求：服务端按报表编码取库里保存的模板与数据集，setParam 只覆盖查询参数 */
export interface AjPdfPreviewReqVO {
  reportCode: string
  setParam?: string
}

/** 导入时不保留、降级的内容与能力提示 */
export interface AjPdfImportWarning {
  code: string
  message: string
  count?: number
}

/** 导入结果（同后端 AjPdfImportRespVO）：转换后的快照（未保存，底图是消毒后的 PDF）、原文件名、页数与提示 */
export interface AjPdfImportRespVO {
  content: string
  fileName?: string
  pageCount?: number
  warnings?: AjPdfImportWarning[] // 去掉的活动内容等，code 如 REMOVED_JAVASCRIPT、FLATTENED_FORM
}

// ========== 管理端（需要登录令牌与权限） ==========

// 获取 PDF 套打报表（设计器、查看器用）；报表不存在或不是 PDF 类型时返回空，还没保存过内容时只有报表编号、编码、名称、类型
export const getPdf = async (reportCode: string) => {
  return await request.get<AjPdfVO | null>({ url: '/report/aj/pdf/get', params: { reportCode } })
}

// 保存 PDF 套打报表：返回保存后的版本号，版本号不一致时后端提示数据已被修改
export const savePdf = async (data: AjPdfSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/pdf/save', data })
}

// 预览：服务端把数据集数据填进库里保存的模板，返回填好数据的快照、同次生成的 PDF（pdfData）与本次实际使用的查询参数
export const previewPdf = async (data: AjPdfPreviewReqVO) => {
  return await request.post<AjPdfVO>({
    url: '/report/aj/pdf/preview',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 导入 PDF（服务端处理）：PDFBox 读取文件作为底图，转成快照返回，并列出提示；只做转换，不保存
export const importPdf = async (file: File) => {
  const data = new FormData()
  data.append('file', file)
  // upload 返回的是整个响应体 { code, data, msg }
  const res = await request.upload<{ data: AjPdfImportRespVO }>({
    url: '/report/aj/pdf/import',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
  return res.data
}

// 导出 PDF（服务端处理）：按报表编码与查询参数重新取数，把业务元素叠加到底图上生成，返回文件流
export const exportPdf = async (data: AjPdfPreviewReqVO) => {
  return (await request.postOriginal({
    url: '/report/aj/pdf/export',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })) as unknown as Blob
}
