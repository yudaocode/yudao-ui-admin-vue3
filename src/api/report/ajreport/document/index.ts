import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'
import type {
  AjReportCopyReqVO,
  AjReportPageReqVO,
  AjReportRespVO,
  AjReportSaveReqVO
} from '../report'

/** 数据报表设计 Response VO（Excel、Word、PDF 共用）：设计详情是模板，预览是填好数据的结果 */
export interface AjDocumentDesignRespVO {
  id?: number // 编号
  reportId?: number // 报表编号：还没保存过内容时也返回，保存设计时带回
  reportCode: string // 报表编码
  reportName?: string // 报表名称
  reportType?: string // 报表类型：excel、word、pdf
  setCodes?: string[] // 数据集编码
  setParam?: string // 查询参数 JSON：{ 数据集编码: { 参数名: 值 } }；预览返回本次实际使用的参数
  content?: string // Univer 快照 JSON
  version?: number // 版本号：始终返回，0 是合法值；保存设计时带回
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 数据报表保存设计 Request VO */
export interface AjDocumentDesignReqVO {
  reportId: number // 取自设计详情：报表删除后同编码重建时拒绝旧设计器保存
  reportCode: string // 报表编码
  setCodes: string[] // 数据集编码：非空白、不含逗号，拼接后 ≤ 255 字符
  setParam: string // 查询参数 JSON，≤ 1024 字符
  content: string // Univer 快照 JSON
  version: number // 取自设计详情或上次保存的返回值，0 是合法值
}

/** 数据报表预览、导出、打印 Request VO */
export interface AjDocumentPreviewReqVO {
  reportCode: string // 报表编码
  setParam?: string // 查询参数 JSON
  exportType?: string // 导出类型：Excel 报表导出必填，见 AJ_EXCEL_EXPORT_TYPE；Word、PDF 不传
}

/** 数据报表导入文件 Response VO：转换后的快照（未保存）与提示 */
export interface AjDocumentImportRespVO {
  content: string // 转换出的设计内容 JSON，未保存
  fileName?: string // 只有 PDF 返回
  pageCount?: number // 只有 PDF 返回
  warnings: {
    code: string // 类型
    message: string // 说明
    count?: number // 个数
  }[] // 不保留、降级或去掉的内容
}

/** 查询数据报表分页 */
export const getDocumentPage = async (params: AjReportPageReqVO) => {
  return await request.get<PageResult<AjReportRespVO[]>>({
    url: '/report/aj/document/page',
    params
  })
}

/** 查询数据报表详情：基本信息、可见范围，不含设计内容 */
export const getDocument = async (id: number) => {
  return await request.get<AjReportRespVO>({ url: '/report/aj/document/get?id=' + id })
}

/** 新增数据报表 */
export const createDocument = async (data: AjReportSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/document/create', data })
}

/** 修改数据报表：必须带 version */
export const updateDocument = async (data: AjReportSaveReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/document/update', data })
}

/** 删除数据报表，同时撤销分享 */
export const deleteDocument = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/document/delete?id=' + id })
}

/** 批量删除数据报表 */
export const deleteDocumentList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/document/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 复制数据报表：分享不复制 */
export const copyDocument = async (data: AjReportCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/document/copy', data })
}

/** 查询数据报表设计内容 */
export const getDocumentDesign = async (reportCode: string) => {
  return await request.get<AjDocumentDesignRespVO | null>({
    url: '/report/aj/document/get-design',
    params: { reportCode }
  })
}

/**
 * 保存数据报表设计：返回新的版本号
 * TODO CANCEL @AI：保存后，为什么要返回新的噢？不是应该重新加载下最新的数据么？和目前交互有关系？
 * 有关系：保存后设计器继续编辑，下次保存要带版本号做并发校验（5 个设计器都用返回值更新）；重新加载要多一次请求，
 * 还会重建画布、丢掉撤销记录和选区，且可能静默读到别人随后保存的版本，绕过冲突提示
 */
export const designDocument = async (data: AjDocumentDesignReqVO) => {
  return await request.put<number>({ url: '/report/aj/document/design', data })
}

/** 预览数据报表：PDF 报表只返回填好数据的快照，由浏览器生成 PDF */
export const previewDocument = async (data: AjDocumentPreviewReqVO) => {
  return await request.post<AjDocumentDesignRespVO>({
    url: '/report/aj/document/preview',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

/** 导入文件：只转换成 type 对应的快照，不保存 */
export const importDocument = async (type: string, file: File) => {
  const data = new FormData()
  data.append('file', file)
  // upload 返回整个响应体
  const res = await request.upload<{ data: AjDocumentImportRespVO }>({
    url: '/report/aj/document/import',
    params: { type },
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
  return res.data
}

/** 导出数据报表：返回文件流 */
export const exportDocument = async (data: AjDocumentPreviewReqVO) => {
  return (await request.postOriginal({
    url: '/report/aj/document/export',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })) as unknown as Blob
}

/**
 * 打印数据报表：目前只支持 Word 报表，返回 PDF 文件流
 * TODO CANCEL @AI：word、pdf、excel 是一致的么？还是存在差别；有差别，都是浏览器打印一份 PDF，只是来源不同：
 * Excel 用导出接口 exportType=pdf（与导出 PDF 同一份）；PDF 报表直接打印浏览器生成的预览，不再请求；
 * Word 的导出是 docx，只能走本接口排版成 PDF（只有 Word 处理类实现，其余类型报「不支持打印」）。按要求不合并处理类，保留本接口
 */
export const printDocument = async (data: AjDocumentPreviewReqVO) => {
  return (await request.postOriginal({
    url: '/report/aj/document/print',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })) as unknown as Blob
}
