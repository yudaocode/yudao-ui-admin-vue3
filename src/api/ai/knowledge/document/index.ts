import request from '@/config/axios'

// AI 知识库文档 VO
export interface KnowledgeDocumentVO {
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
  chunkStrategy?: number // 分段方式：1 AUTO；2 DELIMITER；3 REGEX；4 SMART
  chunkMaxTokens?: number // 分段最大 token 数
  chunkOverlapTokens?: number // 分段重叠 token 数
  delimiter?: string // 分隔符
  chunkRegex?: string // 分段正则
  chunkModelId?: number // 智能分段模型编号
  chunkCount?: number // 分段数
  imageCount?: number // 图片数
  retrievalCount?: number // 召回次数
  processStatus?: number // 处理状态：0 待处理；1 解析中；2 处理中；3 处理完成；4 处理失败
  processDuration?: number // 处理耗时，单位毫秒
  processErrorMessage?: string // 失败原因
  createTime?: Date // 创建时间
}

// AI 知识库文档处理进度 VO
export interface KnowledgeDocumentProcessVO {
  id: number
  processStatus: number
  processErrorMessage?: string
  processDuration?: number
  chunkCount?: number
  imageCount?: number
}

// AI 知识库文档分段规则
export interface KnowledgeDocumentChunkRule {
  chunkStrategy?: number
  chunkMaxTokens?: number
  chunkOverlapTokens?: number
  delimiter?: string
  chunkRegex?: string
  chunkModelId?: number
}

// AI 知识库文档预览 VO
export interface KnowledgeDocumentPreviewVO {
  id: number
  name: string
  url?: string
  fileType?: string
  type: string
  content?: string // ORIGINAL：解析后的纯文本
  mdContent?: string // MARKDOWN
  summary?: {
    pageCount?: number
    elementCount?: number
    tableCount?: number
    imageCount?: number
    chunkCount?: number
    contentLength?: number
    tokens?: number
    parseSnapshot?: Record<string, any>
    engineMetadata?: Record<string, any>
    chunkSnapshot?: Record<string, any>
  } // SUMMARY
}

// AI 知识库文档图片 VO
export interface KnowledgeDocumentImageVO {
  id: number // 编号
  documentId?: number // 文档编号
  chunkId?: number // 关联分段编号
  url: string // 原图地址
  pageNo?: number // 来源页码
  sort?: number // 页内顺序
  figureNo?: string // 图号
  figureTitle?: string // 图题
  sectionTitle?: string // 所属章节
  caption?: string // 图注
  ocrText?: string // OCR 文本
}

// 导入预览处理结果：0 导入；1 拒绝（整批不能提交）；2 跳过；3 覆盖旧文档；4 不导入
export interface KnowledgeDocumentImportPreviewItem {
  name: string
  url: string
  result: number
  duplicated?: boolean
  duplicateType?: string // NAME / CONTENT / NAME_AND_CONTENT / BATCH
  matchedDocumentId?: number
  matchedDocumentName?: string
  parseError?: string
  message: string
}

// 批量导入结果
export interface KnowledgeDocumentCreateListResp {
  ids: number[]
  items: { name: string; result: number; documentId?: number; message: string }[]
}

// AI 知识库文档 API
export const KnowledgeDocumentApi = {
  // 查询知识库文档分页
  getKnowledgeDocumentPage: async (params: any) => {
    return await request.get({ url: `/ai/knowledge/document/page`, params })
  },

  // 查询知识库文档详情
  getKnowledgeDocument: async (id: number): Promise<KnowledgeDocumentVO> => {
    return await request.get({ url: `/ai/knowledge/document/get?id=` + id })
  },

  // 轮询文档处理进度
  getKnowledgeDocumentProcessList: async (ids: number[]): Promise<KnowledgeDocumentProcessVO[]> => {
    return await request.get({
      url: `/ai/knowledge/document/get-process-list`,
      params: { ids: ids.join(',') }
    })
  },

  // 文档预览：类型参见 AiKnowledgeDocumentPreviewTypeEnum
  previewKnowledgeDocument: async (
    id: number,
    type: string
  ): Promise<KnowledgeDocumentPreviewVO> => {
    return await request.get({ url: `/ai/knowledge/document/preview`, params: { id, type } })
  },

  // 导入预览：按库的去重配置逐个文件判定
  previewKnowledgeDocumentImport: async (data: {
    knowledgeId: number
    list: { name: string; url: string }[]
  }): Promise<KnowledgeDocumentImportPreviewItem[]> => {
    return await request.post({ url: `/ai/knowledge/document/import-preview`, data })
  },

  // 新增知识库文档（多个，本地文件或远程链接）
  createKnowledgeDocumentList: async (data: any): Promise<KnowledgeDocumentCreateListResp> => {
    return await request.post({ url: `/ai/knowledge/document/create-list`, data })
  },

  // 修改文档名称与分段规则（不会自动重切）
  updateKnowledgeDocument: async (data: any) => {
    return await request.put({ url: `/ai/knowledge/document/update`, data })
  },

  // 重新分段：沿用已解析正文，按当前分段规则重切
  rechunkKnowledgeDocument: async (id: number, forceModel = false) => {
    return await request.post({
      url: `/ai/knowledge/document/rechunk?id=` + id + '&forceModel=' + forceModel
    })
  },

  // 重新处理（重新解析 + 重切），支持批量
  reprocessKnowledgeDocumentList: async (ids: number[]) => {
    return await request.post({
      url: `/ai/knowledge/document/reprocess`,
      params: { ids: ids.join(',') }
    })
  },

  // 删除知识库文档
  deleteKnowledgeDocument: async (id: number) => {
    return await request.delete({ url: `/ai/knowledge/document/delete?id=` + id })
  },

  // 批量删除知识库文档
  deleteKnowledgeDocumentList: async (ids: number[]) => {
    return await request.delete({
      url: `/ai/knowledge/document/delete-list`,
      params: { ids: ids.join(',') }
    })
  },

  // 查询文档的图片列表
  getKnowledgeDocumentImageList: async (
    documentId: number
  ): Promise<KnowledgeDocumentImageVO[]> => {
    return await request.get({
      url: `/ai/knowledge/document-image/list`,
      params: { documentId }
    })
  },

  // 获取图片的临时访问地址
  getKnowledgeDocumentImageUrl: async (id: number): Promise<string> => {
    return await request.get({ url: `/ai/knowledge/document-image/get-url`, params: { id } })
  }
}
