import request from '@/config/axios'

/** 题库参考资料新增/修改 Request VO */
export interface ExamBankDocumentSaveReqVO {
  id?: number // 编号
  bankId: number // 题库编号
  title: string // 资料标题
  fileUrl?: string // 附件地址
  fileName?: string // 附件原文件名
  content?: string // 资料正文，用于关键词检索
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** 题库参考资料 Response VO */
export interface ExamBankDocumentRespVO {
  id: number // 编号
  bankId: number // 题库编号
  bankName?: string // 题库名称
  title: string // 资料标题
  fileUrl?: string // 附件地址
  fileName?: string // 附件原文件名
  content?: string // 资料正文；只在查询单条时返回
  contentLength: number // 正文字数
  summary?: string // 正文开头的摘要，纯文本
  snippets?: string[] // 正文命中关键词的片段列表，纯文本
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 题库参考资料分页 Request VO */
export interface ExamBankDocumentPageReqVO extends PageParam {
  bankId?: number // 题库编号；不传时检索全部题库
  keyword?: string // 关键词，匹配标题或正文
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 新增参考资料 */
export const createDocument = async (data: ExamBankDocumentSaveReqVO) => {
  return await request.post<number>({ url: '/exam/bank-document/create', data })
}

/** 更新参考资料 */
export const updateDocument = async (data: ExamBankDocumentSaveReqVO) => {
  return await request.put<boolean>({ url: '/exam/bank-document/update', data })
}

/** 删除参考资料 */
export const deleteDocument = async (id: number) => {
  return await request.delete<boolean>({ url: '/exam/bank-document/delete?id=' + id })
}

/** 查询参考资料 */
export const getDocument = async (id: number) => {
  return await request.get<ExamBankDocumentRespVO | null>({
    url: '/exam/bank-document/get?id=' + id
  })
}

/** 查询参考资料分页 */
export const getDocumentPage = async (params: ExamBankDocumentPageReqVO) => {
  return await request.get<PageResult<ExamBankDocumentRespVO>>({
    url: '/exam/bank-document/page',
    params
  })
}

/** 提取文件的文本 */
export const extractDocumentText = async (file: File) => {
  const data = new FormData()
  data.append('file', file)
  const response = await request.upload<IResponse<string>>({
    url: '/exam/bank-document/extract-text',
    data
  })
  return response.data
}
