import request from '@/config/axios'
import type { KnowledgeDocumentChunkRule } from '../document'
import type { KnowledgeSearchConfig } from '../index'

// AI 知识库分段 VO
export interface KnowledgeChunkVO {
  id: number // 编号
  knowledgeId: number // 知识库编号
  documentId: number // 文档编号
  documentName?: string // 文档名称
  content: string // 分段内容
  contentLength: number // 分段内容长度
  tokens: number // token 数量
  vectorId?: string // 向量库编号
  retrievalCount: number // 召回次数
  status: number // 状态：0 启用；1 禁用
  sort?: number // 序号
  paragraphIndex?: number // 段落序号
  source?: number // 来源：10 TEXT 文档正文；20 IMAGE 图片（图注、OCR）
  createTime: number // 创建时间
}

// 召回测试：本次参数（searchConfig 全部可空，逐字段回落到库配置）
export interface KnowledgeChunkSearchReq {
  knowledgeId: number
  content: string
  searchConfig?: KnowledgeSearchConfig
  rerankModelId?: number // 空=用库配置
  retrievalMode?: string // 本次检索模式（只作用于本次请求，不保存）；空=用库配置
}

// 召回测试：邻近分段
export interface KnowledgeChunkNeighbor {
  chunkId: number
  sort?: number
  content: string
}

// 召回测试：图片证据
export interface KnowledgeChunkSearchImage {
  id: number
  url: string
  pageNo?: number
  caption?: string
  figureNo?: string
  figureTitle?: string
  sectionTitle?: string
  ocrText?: string
}

// 召回测试：命中结果
export interface KnowledgeChunkSearchItem {
  chunkId: number
  documentId: number
  documentName?: string
  knowledgeId: number
  sort?: number
  paragraphIndex?: number
  source?: number // 10 TEXT；20 IMAGE
  content: string
  contentLength?: number
  tokens?: number
  score?: number // 最终排序分
  vectorScore?: number
  vectorRank?: number
  keywordScore?: number
  keywordRank?: number
  fusedScore?: number
  rerankScore?: number
  route?: string // VECTOR / KEYWORD / BOTH
  neighborBefore?: KnowledgeChunkNeighbor[]
  neighborAfter?: KnowledgeChunkNeighbor[]
  images?: KnowledgeChunkSearchImage[]
}

// 召回测试：整体响应
export interface KnowledgeChunkSearchResp {
  mode: string // 本次实际执行的路由：混合模式单路失败时为成功的那一路
  degraded: boolean
  degradeReasons?: string[]
  effective?: {
    retrievalMode?: string // 请求的检索模式：本次覆盖值或库配置
    searchConfig: KnowledgeSearchConfig
    rerankModelId?: number
  }
  diagnostics?: {
    vectorCount?: number
    keywordCount?: number
    fusedCount?: number
    rerankCount?: number
    costMs?: {
      embeddingAndVector?: number
      keyword?: number
      fusion?: number
      rerank?: number
      neighbor?: number
      total?: number
    }
  }
  list: KnowledgeChunkSearchItem[]
}

// AI 知识库分段 API
export const KnowledgeChunkApi = {
  // 查询知识库分段分页
  getKnowledgeChunkPage: async (params: any) => {
    return await request.get({ url: `/ai/knowledge/chunk/page`, params })
  },

  // 查询知识库分段详情
  getKnowledgeChunk: async (id: number): Promise<KnowledgeChunkVO> => {
    return await request.get({ url: `/ai/knowledge/chunk/get?id=` + id })
  },

  // 删除知识库分段
  deleteKnowledgeChunk: async (id: number) => {
    return await request.delete({ url: `/ai/knowledge/chunk/delete?id=` + id })
  },

  // 新增知识库分段
  createKnowledgeChunk: async (data: { documentId: number; content: string }) => {
    return await request.post({ url: `/ai/knowledge/chunk/create`, data })
  },

  // 修改知识库分段
  updateKnowledgeChunk: async (data: { id: number; content: string }) => {
    return await request.put({ url: `/ai/knowledge/chunk/update`, data })
  },

  // 修改知识库分段状态
  updateKnowledgeChunkStatus: async (data: { id: number; status: number }) => {
    return await request.put({ url: `/ai/knowledge/chunk/update-status`, data })
  },

  // 导入第二步：分段预览（智能分段会调用模型）
  splitContent: async (
    data: { knowledgeId: number; url: string; fileType?: string } & KnowledgeDocumentChunkRule
  ): Promise<KnowledgeChunkVO[]> => {
    return await request.post({ url: `/ai/knowledge/chunk/split`, data })
  },

  // 智能分段预计调用模型次数（只解析，不调用模型；非智能分段为 0）
  estimateSplitCalls: async (
    data: { knowledgeId: number; url: string; fileType?: string } & KnowledgeDocumentChunkRule
  ): Promise<{ estimatedModelCalls: number }> => {
    return await request.post({ url: `/ai/knowledge/chunk/split-estimate`, data })
  },

  // 召回测试
  searchKnowledgeChunk: async (
    data: KnowledgeChunkSearchReq
  ): Promise<KnowledgeChunkSearchResp> => {
    return await request.post({ url: `/ai/knowledge/chunk/search`, data })
  },

  // 召回对比：同一问题按指定检索模式检索；业务失败不弹全局提示，返回 { failed, msg } 供页面就地展示
  searchKnowledgeChunkForCompare: async (
    data: KnowledgeChunkSearchReq
  ): Promise<KnowledgeChunkSearchResp | KnowledgeChunkSearchFailure> => {
    return await request.post({
      url: `/ai/knowledge/chunk/search`,
      data,
      requestKey: `/ai/knowledge/chunk/search#compare-${data.retrievalMode}`,
      transformResponse: [toCompareResponse]
    })
  }
}

// 召回对比：失败结果
export interface KnowledgeChunkSearchFailure {
  failed: true
  code: number
  msg: string
}

/** 把业务错误（code 非 0，且不是需要登录处理的 401）转成成功响应里的失败结果，避免并行请求各自弹出全局错误 */
const toCompareResponse = (raw: any) => {
  let data = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch {
      return raw
    }
  }
  if (data && typeof data.code === 'number' && data.code !== 0 && data.code !== 401) {
    return { code: 0, data: { failed: true, code: data.code, msg: data.msg || '检索失败' } }
  }
  return data
}
