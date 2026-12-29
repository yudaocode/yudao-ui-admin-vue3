import {
  KnowledgeDedupActionEnum,
  KnowledgeDedupStrategyEnum,
  KnowledgeDocumentProcessStatusEnum,
  KnowledgeFusionStrategyEnum,
  KnowledgeParseEngineEnum
} from '@/utils/constants'

/** AI 知识库的文档状态判断、默认配置与分段预设；选项文案走字典 ai_knowledge_* */

/** 文档是否处理中（解析中、处理中）：不能重新处理、重新分段、删除 */
export function isKnowledgeDocumentProcessing(document: { processStatus?: number }) {
  return (
    document.processStatus === KnowledgeDocumentProcessStatusEnum.PARSING ||
    document.processStatus === KnowledgeDocumentProcessStatusEnum.PROCESSING
  )
}

/** 文档是否未结束（待处理、解析中、处理中）：列表据此轮询状态 */
export function isKnowledgeDocumentUnfinished(document: { processStatus?: number }) {
  return (
    document.processStatus === KnowledgeDocumentProcessStatusEnum.PENDING ||
    isKnowledgeDocumentProcessing(document)
  )
}

export const KnowledgeImportResultOptions: Record<number, { label: string; type: string }> = {
  0: { label: '正常导入', type: 'success' },
  1: { label: '拒绝（重复）', type: 'danger' },
  2: { label: '跳过（重复）', type: 'info' },
  3: { label: '覆盖旧文档', type: 'warning' },
  4: { label: '不导入', type: 'danger' }
} // 导入预览处理结果的展示：type 为 Tag 类型

export const KnowledgeDelimiterPresets = [
  { label: '换行', value: '\n' },
  { label: '双换行', value: '\n\n' },
  { label: '句号', value: '。' },
  { label: '分号', value: '；' },
  { label: '英文句点', value: '. ' },
  { label: '---', value: '---' }
] // 分隔符预设

export const KnowledgeRegexPresets = [
  { label: 'Markdown 标题', value: '(?m)^#{1,6} ' },
  { label: '第 N 章节条', value: '(?m)^第[一二三四五六七八九十百0-9]+[章节条]' },
  { label: '数字编号', value: '(?m)^\\d+\\.\\s' }
] // 正则预设（RE2 语法，不含反向引用和前后断言）

/** 默认的知识库配置 */
export function getDefaultSearchConfig() {
  return {
    topK: 5,
    similarityThreshold: 0,
    neighborChunkCount: 0,
    recallCandidateCount: 50,
    fusionStrategy: KnowledgeFusionStrategyEnum.RRF,
    rrfK: 60,
    denseWeight: 0.5,
    rerankCandidateCount: 20
  }
}

/** 默认解析配置 */
export function getDefaultParseConfig() {
  return {
    engine: KnowledgeParseEngineEnum.BUILTIN,
    ocrEnabled: false,
    tableStructureEnabled: false,
    imageExtractEnabled: true,
    imageOcrEnabled: false
  }
}

/** 默认去重配置 */
export function getDefaultDedupConfig() {
  return {
    strategy: KnowledgeDedupStrategyEnum.CONTENT,
    action: KnowledgeDedupActionEnum.REJECT
  }
}
