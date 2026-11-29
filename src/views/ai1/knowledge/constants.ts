/** AI 知识库相关的枚举、预设与工具，取值与后端保持一致；选项文案走字典 ai1_knowledge_* */

/** 检索模式（字符串） */
export const KnowledgeRetrievalModeEnum = { VECTOR: 'VECTOR', KEYWORD: 'KEYWORD', HYBRID: 'HYBRID' }

/** 全文索引状态：0 未构建；10 构建中；20 就绪；30 失败 */
export const KnowledgeSearchIndexStatusEnum = { NONE: 0, BUILDING: 10, READY: 20, FAIL: 30 }

/** 融合策略 */
export const KnowledgeFusionStrategyEnum = { RRF: 1, WEIGHTED_SUM: 2 }

/** 解析引擎 */
export const KnowledgeParseEngineEnum = { BUILTIN: 1, DOCLING: 2 }

/** 去重策略 */
export const KnowledgeDedupStrategyEnum = { NONE: 0, NAME: 1, CONTENT: 2, NAME_OR_CONTENT: 3 }

/** 冲突动作 */
export const KnowledgeDedupActionEnum = { REJECT: 0, SKIP: 1, OVERWRITE: 2 }

/** 文档处理状态 */
export const KnowledgeDocumentProcessStatusEnum = {
  PENDING: 0,
  PARSING: 1,
  PROCESSING: 2,
  SUCCESS: 3,
  FAIL: 4
}

/** 文档是否处理中（解析中、处理中）：不能重新处理、重新分段、删除 */
export const isKnowledgeDocumentProcessing = (document: { processStatus?: number }) =>
  document.processStatus === KnowledgeDocumentProcessStatusEnum.PARSING ||
  document.processStatus === KnowledgeDocumentProcessStatusEnum.PROCESSING

/** 文档是否未结束（待处理、解析中、处理中）：列表据此轮询状态 */
export const isKnowledgeDocumentUnfinished = (document: { processStatus?: number }) =>
  document.processStatus === KnowledgeDocumentProcessStatusEnum.PENDING ||
  isKnowledgeDocumentProcessing(document)

/** 文档来源 */
export const KnowledgeDocumentSourceEnum = { UPLOAD: 10, URL: 20 }

/** 文档分段方式 */
export const KnowledgeChunkStrategyEnum = { AUTO: 1, DELIMITER: 2, REGEX: 3, SMART: 4 }

/** 分段来源：10 文档正文；20 图片（图注、OCR） */
export const KnowledgeChunkSourceEnum = { TEXT: 10, IMAGE: 20 }

/** 导入预览处理结果 */
export const KnowledgeImportResultEnum = {
  IMPORT: 0,
  REJECT: 1,
  SKIP: 2,
  OVERWRITE: 3,
  CONFLICT: 4
}
export const KnowledgeImportResultOptions: Record<number, { label: string; type: string }> = {
  0: { label: '正常导入', type: 'success' },
  1: { label: '拒绝（重复）', type: 'danger' },
  2: { label: '跳过（重复）', type: 'info' },
  3: { label: '覆盖旧文档', type: 'warning' },
  4: { label: '不导入', type: 'danger' }
}

/** 分隔符预设 */
export const KnowledgeDelimiterPresets = [
  { label: '换行', value: '\n' },
  { label: '双换行', value: '\n\n' },
  { label: '句号', value: '。' },
  { label: '分号', value: '；' },
  { label: '英文句点', value: '. ' },
  { label: '---', value: '---' }
]

/** 正则预设（RE2 语法，不含反向引用和前后断言） */
export const KnowledgeRegexPresets = [
  { label: 'Markdown 标题', value: '(?m)^#{1,6} ' },
  { label: '第 N 章节条', value: '(?m)^第[一二三四五六七八九十百0-9]+[章节条]' },
  { label: '数字编号', value: '(?m)^\\d+\\.\\s' }
]

/** 格式化文件大小 */
export const formatFileSize = (size?: number) => {
  if (size === undefined || size === null) return '-'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

/** 格式化耗时 */
export const formatDuration = (ms?: number) => {
  if (ms === undefined || ms === null) return '-'
  if (ms < 1000) return `${ms} ms`
  return `${(ms / 1000).toFixed(1)} s`
}

/** 默认的知识库配置，与后端缺省值一致 */
export const getDefaultSearchConfig = () => ({
  topK: 5,
  similarityThreshold: 0,
  neighborChunkCount: 0,
  recallCandidateCount: 50,
  fusionStrategy: KnowledgeFusionStrategyEnum.RRF,
  rrfK: 60,
  denseWeight: 0.5,
  rerankCandidateCount: 20
})
export const getDefaultParseConfig = () => ({
  engine: KnowledgeParseEngineEnum.BUILTIN,
  ocrEnabled: false,
  tableStructureEnabled: false,
  imageExtractEnabled: true,
  imageOcrEnabled: false
})
export const getDefaultDedupConfig = () => ({
  strategy: KnowledgeDedupStrategyEnum.CONTENT,
  action: KnowledgeDedupActionEnum.REJECT
})

// TODO @AI：看看是不是放到 constants 里噢；更符合项目的习惯噢；
