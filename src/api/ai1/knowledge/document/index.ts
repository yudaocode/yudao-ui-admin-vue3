import request from '@/config/axios'

/** AI 知识库文档分页 Request VO */
export interface AiKnowledgeDocumentPageReqVO extends PageParam {
  knowledgeId: number // 知识库编号
  name?: string // 文档名称
  processStatus?: number // 处理状态：0 待处理；1 解析中；2 处理中；3 处理完成；4 处理失败
}

/** AI 知识库文档 Response VO */
export interface AiKnowledgeDocumentRespVO {
  id: number // 编号
  knowledgeId: number // 知识库编号
  name: string // 文档名称
  url?: string // 文件地址
  source?: number // 来源：10 上传；20 远程链接
  fileType?: string // 文件类型
  fileSize?: number // 文件大小，单位字节
  pageCount?: number // 页数
  elementCount?: number // 结构元素数
  tableCount?: number // 表格数
  contentLength?: number // 字符数
  tokens?: number // token 数
  contentHash?: string // 解析文本的 SHA-256
  chunkStrategy?: number // 分段方式：1 AUTO；2 DELIMITER；3 REGEX；4 SMART
  chunkMaxTokens?: number // 分段最大 token 数
  chunkOverlapTokens?: number // 分段重叠 token 数
  delimiter?: string // 分隔符
  chunkRegex?: string // 分段正则
  chunkModelId?: number // 智能分段模型编号
  chunkCount?: number // 分段数
  imageCount?: number // 图片数
  retrievalCount?: number // 召回次数
  processStatus: number // 处理状态：0 待处理；1 解析中；2 处理中；3 处理完成；4 处理失败
  processDuration?: number // 处理耗时，单位毫秒
  processErrorMessage?: string // 失败原因
  createTime: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** AI 知识库文档处理进度 Response VO */
export interface AiKnowledgeDocumentProcessRespVO {
  id: number // 文档编号
  processStatus: number // 处理状态
  processErrorMessage?: string // 处理失败消息
  processDuration?: number // 最近一次处理耗时，单位毫秒
  chunkCount?: number // 分段数
  imageCount?: number // 图片数
}

/** AI 知识库文档分段规则 Request VO */
export interface AiKnowledgeChunkRuleReqVO {
  chunkStrategy?: number // 分段方式：1 自动；2 按分隔符；3 正则；4 智能
  chunkMaxTokens?: number // 分段的最大 Token 数
  chunkOverlapTokens?: number // 分段重叠 Token 数，空值按切分器默认
  delimiter?: string // 分隔符，按分隔符时必填
  chunkRegex?: string // 正则表达式，正则时必填
  chunkModelId?: number // 智能分段使用的对话模型编号，智能时必填
}

/** AI 知识库文档预览的解析摘要 */
export interface AiKnowledgeDocumentPreviewSummary {
  pageCount?: number // 页数
  elementCount?: number // 结构元素数
  tableCount?: number // 表格数
  imageCount?: number // 图片数
  chunkCount?: number // 分段数
  contentLength?: number // 内容长度
  tokens?: number // Token 数
  parseSnapshot?: Record<string, any> // 本次处理实际使用的解析配置快照
  engineMetadata?: Record<string, any> // 解析器返回的元数据
  splitter?: string // 自动分段实际选用的切分器
}

/** AI 知识库文档预览 Response VO */
export interface AiKnowledgeDocumentPreviewRespVO {
  id: number // 文档编号
  name?: string // 文档名称
  url?: string // 文档 URL
  fileType?: string // 文件格式
  type: string // 预览类型：ORIGINAL、MARKDOWN、SUMMARY
  content?: string // ORIGINAL：解析后的纯文本
  mdContent?: string // MARKDOWN
  mdSource?: string // MARKDOWN 来源：DOCLING Docling 产出；ORIGINAL Markdown 源文件原文
  mdEmptyReason?: string // MARKDOWN 为空的原因
  summary?: AiKnowledgeDocumentPreviewSummary // SUMMARY
}

/** AI 知识库文档图片 Response VO */
export interface AiKnowledgeDocumentImageRespVO {
  id: number // 编号
  knowledgeId: number // 知识库编号
  documentId: number // 文档编号
  chunkId?: number // 关联分段编号
  url: string // 原图地址
  pageNo?: number // 来源页码
  sort: number // 页内顺序
  figureNo?: string // 图号
  figureTitle?: string // 图题
  sectionTitle?: string // 所属章节
  caption?: string // 图注
  ocrText?: string // OCR 文本
}

/** AI 知识库文档导入预览的单个文档 */
export interface AiKnowledgeDocumentImportPreviewDocument {
  name: string // 文档名称
  url: string // 文档 URL
}

/** AI 知识库文档导入预览 Request VO */
export interface AiKnowledgeDocumentImportPreviewReqVO {
  knowledgeId: number // 知识库编号
  list: AiKnowledgeDocumentImportPreviewDocument[] // 文档列表
}

/** AI 知识库文档导入预览 Response VO：result 0 导入；1 拒绝（整批不能提交）；2 跳过；3 覆盖旧文档；4 不导入 */
export interface AiKnowledgeDocumentImportPreviewRespVO {
  name?: string // 文档名称
  url?: string // 文档 URL
  result: number // 处理结果
  duplicated: boolean // 是否重复
  duplicateType?: number // 1 按文件名重复；2 按内容重复；3 文件名和内容均重复；4 与本批其他文件重复
  matchedDocumentId?: number // 命中的已有文档编号
  matchedDocumentName?: string // 命中的已有文档名称
  contentHash?: string // 解析文本的 SHA-256
  parseError?: string // 预解析失败的原因
  dedupStrategy?: number // 本次预览实际使用的去重策略，提交时作为 expectedDedupStrategy 带回
  dedupAction?: number // 本次预览实际使用的冲突动作，提交时作为 expectedDedupAction 带回
  message: string // 面向用户的提示
}

/** AI 知识库文档批量创建的单个文档 */
export interface AiKnowledgeDocumentCreateListDocument {
  name: string // 文档名称
  url: string // 文档 URL
  source?: number // 导入方式：10 上传；20 远程链接，缺省 10
  fileType?: string // 文件格式
  fileSize?: number // 原文件字节数
  expectedResult?: number // 导入预览时该文件的处理结果
  expectedMatchedDocumentId?: number // 导入预览时命中的已有文档编号
}

/** AI 知识库文档批量创建 Request VO */
export interface AiKnowledgeDocumentCreateListReqVO extends AiKnowledgeChunkRuleReqVO {
  knowledgeId: number // 知识库编号
  expectedDedupStrategy?: number // 导入预览时的去重策略
  expectedDedupAction?: number // 导入预览时的冲突动作
  list: AiKnowledgeDocumentCreateListDocument[] // 文档列表
}

/** AI 知识库文档批量创建的单个文件结果；changed 为 true 表示与导入预览时的预期不一致，该文件未导入，需重新预览确认 */
export interface AiKnowledgeDocumentCreateListItem {
  name?: string // 文档名称
  result?: number // 结果
  documentId?: number // 文档编号；跳过或不导入时为空
  message?: string // 提示
  changed?: boolean // 是否与导入预览时的预期不一致
}

/** AI 知识库文档批量创建 Response VO */
export interface AiKnowledgeDocumentCreateListRespVO {
  ids: number[] // 实际创建的文档编号
  items: AiKnowledgeDocumentCreateListItem[] // 逐个文件的处理结果，与请求顺序一致
}

/** AI 知识库文档更新 Request VO */
export interface AiKnowledgeDocumentUpdateReqVO extends AiKnowledgeChunkRuleReqVO {
  id: number // 编号
  name?: string // 名称
}

/** 获得知识库文档分页 */
export const getKnowledgeDocumentPage = async (params: AiKnowledgeDocumentPageReqVO) => {
  return await request.get<PageResult<AiKnowledgeDocumentRespVO[]>>({
    url: '/ai1/knowledge/document/page',
    params
  })
}

/** 获得知识库文档 */
export const getKnowledgeDocument = async (id: number) => {
  return await request.get<AiKnowledgeDocumentRespVO>({
    url: '/ai1/knowledge/document/get?id=' + id
  })
}

/** 获得文档处理进度列表，用于轮询 */
export const getKnowledgeDocumentProcessList = async (ids: number[]) => {
  return await request.get<AiKnowledgeDocumentProcessRespVO[]>({
    url: '/ai1/knowledge/document/get-process-list',
    params: { ids: ids.join(',') }
  })
}

/** 预览文档：类型参见 AiKnowledgeDocumentPreviewTypeEnum */
export const previewKnowledgeDocument = async (id: number, type: string) => {
  return await request.get<AiKnowledgeDocumentPreviewRespVO>({
    url: '/ai1/knowledge/document/preview',
    params: { id, type }
  })
}

/** 导入预览：按库的去重配置逐个文件判定 */
export const previewKnowledgeDocumentImport = async (
  data: AiKnowledgeDocumentImportPreviewReqVO
) => {
  return await request.post<AiKnowledgeDocumentImportPreviewRespVO[]>({
    url: '/ai1/knowledge/document/import-preview',
    data
  })
}

/** 创建知识库文档（多个，本地文件或远程链接）；带上导入预览的预期（expectedXxx）时，提交会核对 */
export const createKnowledgeDocumentList = async (data: AiKnowledgeDocumentCreateListReqVO) => {
  return await request.post<AiKnowledgeDocumentCreateListRespVO>({
    url: '/ai1/knowledge/document/create-list',
    data
  })
}

/** 更新文档名称与分段规则（不会自动重切） */
export const updateKnowledgeDocument = async (data: AiKnowledgeDocumentUpdateReqVO) => {
  return await request.put<boolean>({ url: '/ai1/knowledge/document/update', data })
}

/** 重新分段：沿用已解析正文，按当前分段规则重切；智能分段会重新调用模型 */
export const rechunkKnowledgeDocument = async (id: number) => {
  return await request.post<boolean>({ url: '/ai1/knowledge/document/rechunk?id=' + id })
}

/** 重新处理（重新解析 + 重切），支持批量 */
export const reprocessKnowledgeDocumentList = async (ids: number[]) => {
  return await request.post<boolean>({
    url: '/ai1/knowledge/document/reprocess',
    params: { ids: ids.join(',') }
  })
}

/** 删除知识库文档 */
export const deleteKnowledgeDocument = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/knowledge/document/delete?id=' + id })
}

/** 批量删除知识库文档 */
export const deleteKnowledgeDocumentList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/ai1/knowledge/document/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 获得文档的图片列表 */
export const getKnowledgeDocumentImageList = async (documentId: number) => {
  return await request.get<AiKnowledgeDocumentImageRespVO[]>({
    url: '/ai1/knowledge/document-image/list',
    params: { documentId }
  })
}
