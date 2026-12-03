import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** Excel 报表（形状同源 ReportExcelDto） */
export interface AjExcelVO {
  id?: number
  reportId?: number // 报表编号，取自报表目录；还没保存过内容时也返回，保存时带回；预览不返回
  reportCode: string
  reportName?: string
  reportType?: string
  setCodes?: string[] // 数据集编码
  setParam?: string // 数据集查询参数，JSON 字符串：{ 数据集编码: { 参数名: 值 } }
  content?: string // Univer 工作簿快照的 JSON 字符串：详情是模板，预览是展开数据后的结果
  total?: number
  version?: number // 版本号：设计器保存时带回；匿名分享不返回
  createTime?: Date
  updateTime?: Date
}

/** 查询参数的显示设置（上游跟进 UP-F01）；没有设置的参数按文本框显示，标签为参数名 */
export interface AjExcelParamConfig {
  label?: string // 中文显示名
  type?: string // 控件类型，取值见 utils/constants.ts 的 AJ_EXCEL_PARAM_TYPE
  multiple?: boolean // 下拉多选：值用英文逗号拼接后提交，与 SQL 的 in (${参数}) 配合
  dictType?: string // 字典下拉：预览时后端按宿主字典填入 options（只取开启的），匿名分享同样可用
  options?: { label: string; value: string }[] // 固定选项；配了 dictType 时由后端覆盖
  defaultValue?: string // 默认值：设计器保存时写入 setParam，覆盖数据集的示例值
}

/**
 * Excel 专属的查看设置：设计器保存在工作簿快照 custom 的 ajViewConfig 键，随 content 往返，
 * 管理端预览、匿名分享、导出都读同一份（同后端 AjUniverSnapshotUtil#KEY_CUSTOM_VIEW_CONFIG）；没有该键时与旧报表行为一致
 */
export interface AjExcelViewConfig {
  params?: Record<string, Record<string, AjExcelParamConfig>> // { 数据集编码: { 参数名: 设置 } }
  pageOrientation?: string // 导出、打印的 A4 纸张方向，取值见 utils/constants.ts 的 AJ_EXCEL_PAGE_ORIENTATION（上游跟进 UP-F03）；不设置时同旧报表
  hideHeaders?: boolean // 查看器隐藏行号、列标（上游跟进 UP-F04）
  hideBlank?: boolean // 查看器收起内容区域以外的空白行列（上游跟进 UP-F04）
  pagination?: AjExcelPaginationConfig // 查看器展示分页（上游跟进 AF.23）；后端不读，导出、打印仍是完整工作簿
}

/**
 * 查看器的展示分页（上游跟进 AF.23）：只在浏览器里把一个工作表按行切页显示，服务端仍返回完整的预览快照
 */
export interface AjExcelPaginationConfig {
  enabled?: boolean
  sheetId?: string // 分页的工作表编号；为空或找不到时为第一个可见的工作表
  headerRows?: number // 表头行数：从第 1 行起这些行每页重复显示，默认 1
  pageSize?: number // 每页行数（不含表头），默认见 AJ_EXCEL_PAGE_SIZES[0]
}

/** 保存 Excel 报表请求（按 reportCode 新增或更新） */
export interface AjExcelSaveReqVO {
  reportId: number // 报表编号，取自详情：报表删除后同编码重建时，旧设计器的保存被拒绝
  reportCode: string
  setCodes: string[] // 数据集编码：非空白、首尾无空白、不含逗号，拼接后 ≤ 255 字符
  setParam: string // JSON 字符串，≤ 1024 字符
  content: string // Univer 工作簿快照的 JSON 字符串
  version?: number | null // 版本号：首次保存为空，之后带回详情或上次保存返回的版本号
}

/**
 * 预览请求：服务端按报表编码取库里保存的工作簿与数据集，setParam 为数据集查询参数的 JSON 字符串；
 * setParam 为空时用库里保存的，非空（含 {}）时用请求的
 */
export interface AjExcelPreviewReqVO {
  reportCode?: string
  setParam?: string
}

/** 导出请求：数据集与工作簿同预览，但只用请求的 setParam，为空时不带查询参数（不回退库里保存的） */
export interface AjExcelExportReqVO {
  reportCode?: string
  setParam?: string
  exportType: string // 取值见 utils/constants.ts 的 AJ_EXCEL_EXPORT_TYPE
}

// ========== 管理端（需要登录令牌与权限） ==========

// 获取 Excel 报表（设计器、查看器用）；报表不存在或不是 Excel 类型时返回空，还没保存过内容时只有报表编号、编码、名称、类型
export const getExcel = async (reportCode: string) => {
  return await request.get<AjExcelVO | null>({
    url: '/report/aj/excel/get',
    params: { reportCode }
  })
}

// 保存 Excel 报表：返回保存后的版本号，版本号或报表编号不一致时后端提示数据已被修改
export const saveExcel = async (data: AjExcelSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/excel/save', data })
}

// 预览：服务端把数据集数据展开进库里保存的工作簿，返回展开后的快照（公式格只带重算后的值）与本次实际使用的查询参数
export const previewExcel = async (data: AjExcelPreviewReqVO) => {
  return await request.post<AjExcelVO>({
    url: '/report/aj/excel/preview',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 导入 xlsx：服务端读取文件，转成 Univer 工作簿快照的 JSON 字符串返回；只做转换，不保存
export const importExcel = async (file: File) => {
  const data = new FormData()
  data.append('file', file)
  // upload 返回的是整个响应体 { code, data, msg }，快照在 data 里
  const res = await request.upload<{ data: string }>({
    url: '/report/aj/excel/import',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
  return res.data
}

// 导出（服务端处理）：按报表编码与查询参数重新取数展开，写成 xlsx、PDF 或 Word（docx），返回文件流
export const exportExcel = async (data: AjExcelExportReqVO) => {
  return (await request.postOriginal({
    url: '/report/aj/excel/export',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })) as unknown as Blob
}
