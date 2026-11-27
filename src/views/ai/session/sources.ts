import type { SessionMessageChunk, SessionMessageWebPage } from '@/api/ai/session/message'

/** 来源类型：网页、知识引用 */
export type SessionSourceType = 'web' | 'knowledge'

/** 知识引用的文档 */
export interface SessionSourceDocument {
  key: string // 分组标识
  name?: string // 文档名称
  chunks: SessionMessageChunk[] // 命中的分段，保持原顺序
}

/** 知识引用的知识库 */
export interface SessionSourceKnowledge {
  key: string // 分组标识
  id?: number // 知识库编号，老记录可能为空
  documents: SessionSourceDocument[] // 引用的文档
}

/** 是否 http(s) 地址 */
// TODO @AI：这个适合在全局吧。
export const isHttpUrl = (url?: string) => /^https?:\/\//i.test((url || '').trim())

/** 网页去重：按非空链接去重，保留首次出现的；没有链接但有标题或摘要的结果逐条保留 */
export const getUniqueWebPages = (pages?: SessionMessageWebPage[]) => {
  const urls = new Set<string>()
  return (pages || []).filter((page) => {
    const url = (page.url || '').trim()
    if (!url) {
      return !!(page.title || page.name || page.summary || page.snippet)
    }
    if (urls.has(url)) {
      return false
    }
    urls.add(url)
    return true
  })
}

/** 知识引用分组：按知识库、文档聚合；缺知识库编号的引用归入同一组，缺文档编号时按文档名称聚合 */
export const getKnowledgeGroups = (chunks?: SessionMessageChunk[]) => {
  const knowledgeMap = new Map<string, SessionSourceKnowledge>()
  const documentMap = new Map<string, SessionSourceDocument>()
  ;(chunks || []).forEach((chunk) => {
    const knowledgeKey = chunk.knowledgeId == null ? 'none' : `id:${chunk.knowledgeId}`
    let knowledge = knowledgeMap.get(knowledgeKey)
    if (!knowledge) {
      knowledge = { key: knowledgeKey, id: chunk.knowledgeId ?? undefined, documents: [] }
      knowledgeMap.set(knowledgeKey, knowledge)
    }
    const documentKey =
      knowledgeKey +
      (chunk.documentId == null ? `|name:${chunk.documentName || ''}` : `|id:${chunk.documentId}`)
    let doc = documentMap.get(documentKey)
    if (!doc) {
      doc = { key: documentKey, name: chunk.documentName, chunks: [] }
      documentMap.set(documentKey, doc)
      knowledge.documents.push(doc)
    }
    doc.chunks.push(chunk)
  })
  return [...knowledgeMap.values()]
}

/** 知识引用入口文案：全部带知识库编号时按知识库计数，否则按引用条数计数 */
export const getKnowledgeLabel = (chunks?: SessionMessageChunk[]) => {
  const list = chunks || []
  if (list.length === 0) {
    return ''
  }
  if (list.some((chunk) => chunk.knowledgeId == null)) {
    return `${list.length} 条知识引用`
  }
  return `${new Set(list.map((chunk) => chunk.knowledgeId)).size} 个知识库`
}

// TODO @AI：挪到 utils 里？