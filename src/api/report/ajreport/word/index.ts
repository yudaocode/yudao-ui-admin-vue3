import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** Word 报表（同后端 AjWordRespVO）：详情是模板，预览是服务端填好数据的结果 */
export interface AjWordVO {
  id?: number
  reportId?: number // 报表编号，取自报表目录；还没保存过内容时也返回，保存时带回
  reportName?: string
  reportCode: string
  reportType?: string
  setCodes?: string[] // 数据集编码
  setParam?: string // 数据集查询参数，JSON 字符串：{ 数据集编码: { 参数名: 值 } }；预览返回本次实际使用的参数
  content?: string // Univer 文档快照（IDocumentData）的 JSON 字符串
  version?: number // 版本号：设计器保存时带回
  createTime?: Date
  updateTime?: Date
}

/** 保存 Word 报表请求（按 reportCode 新增或更新） */
export interface AjWordSaveReqVO {
  reportId: number // 报表编号，取自详情：报表删除后同编码重建时，旧设计器的保存被拒绝
  reportCode: string
  setCodes: string[] // 数据集编码：非空白、首尾无空白、不含逗号，拼接后 ≤ 255 字符
  setParam: string // JSON 字符串，≤ 1024 字符
  content: string // Univer 文档快照的 JSON 字符串
  version?: number | null // 版本号：首次保存为空，之后带回详情或上次保存返回的版本号
}

/** 预览、导出、打印请求：服务端按报表编码取库里保存的模板与数据集，setParam 只覆盖查询参数 */
export interface AjWordPreviewReqVO {
  reportCode: string
  setParam?: string
}

/** 导入时不保留、降级的元素（同 yudao-univer 的 IDocImportWarning） */
export interface AjWordImportWarning {
  code: string
  message: string
  count?: number
}

/** 导入结果：转换后的快照（未保存）与丢失清单 */
export interface AjWordImportRespVO {
  content: string
  warnings: AjWordImportWarning[]
}

// ========== 管理端（需要登录令牌与权限） ==========

// 获取 Word 报表（设计器、查看器用）；报表不存在或不是 Word 类型时返回空，还没保存过内容时只有报表编号、编码、名称、类型
export const getWord = async (reportCode: string) => {
  return await request.get<AjWordVO | null>({ url: '/report/aj/word/get', params: { reportCode } })
}

// 保存 Word 报表：返回保存后的版本号，版本号不一致时后端提示数据已被修改
export const saveWord = async (data: AjWordSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/word/save', data })
}

// 预览：服务端把数据集数据填进库里保存的文档，返回填好数据的快照与本次实际使用的查询参数
export const previewWord = async (data: AjWordPreviewReqVO) => {
  return await request.post<AjWordVO>({
    url: '/report/aj/word/preview',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 导入 docx（服务端处理）：POI 读取文件，转成文档快照返回，并列出不保留、降级的元素；只做转换，不保存
export const importWord = async (file: File) => {
  const data = new FormData()
  data.append('file', file)
  // upload 返回的是整个响应体 { code, data, msg }
  const res = await request.upload<{ data: AjWordImportRespVO }>({
    url: '/report/aj/word/import',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
  return res.data
}

// 导出 docx（服务端处理）：按报表编码与查询参数重新取数生成，返回文件流
export const exportWord = async (data: AjWordPreviewReqVO) => {
  return (await request.postOriginal({
    url: '/report/aj/word/export',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })) as unknown as Blob
}

// 打印：服务端按报表编码与查询参数重新取数，用同一份填好数据的文档生成 PDF，返回文件流
export const printWord = async (data: AjWordPreviewReqVO) => {
  return (await request.postOriginal({
    url: '/report/aj/word/print',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })) as unknown as Blob
}
