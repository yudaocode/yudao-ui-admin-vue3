import type { AiKnowledgeChunkRuleReqVO } from '../document'
import type { AiKnowledgeSearchConfig } from '../index'

import request from '@/config/axios'

/** AI 知识库分段分页 Request VO */
export interface AiKnowledgeChunkPageReqVO extends PageParam {
  id?: number // 分段编号：精确定位某个分段，仍限定在该文档内
  documentId: number // 文档编号
  content?: string // 分段内容关键字
  status?: number // 分段状态
}

/** AI 知识库分段 Response VO */
export interface AiKnowledgeChunkRespVO {
  id?: number // 编号
  knowledgeId?: number // 知识库编号
  documentId?: number // 文档编号
  documentName?: string // 文档名称
  content: string // 分段内容
  contentLength: number // 分段内容长度
  tokens: number // token 数量
  vectorId?: string // 向量库编号
  retrievalCount?: number // 召回次数
  status?: number // 状态：0 启用；1 禁用
  sort?: number // 文档内排序，从 1 开始
  paragraphIndex?: number // 原文段落序号，从 0 开始
  source?: number // 来源：10 TEXT 文档正文；20 IMAGE 图片（图注、OCR）
  contentHash?: string // 内容哈希（SHA-256）
  createTime?: number // 创建时间
}

/** AI 知识库分段新增/修改 Request VO */
export interface AiKnowledgeChunkSaveReqVO {
  id?: number // 编号（修改必填）
  documentId?: number // 知识库文档编号（新增必填）
  content: string // 分段内容
}

/** AI 知识库分段状态修改 Request VO */
export interface AiKnowledgeChunkUpdateStatusReqVO {
  id: number // 编号
  status: number // 状态
}

/** AI 知识库分段预览 Request VO */
export interface AiKnowledgeChunkSplitReqVO extends AiKnowledgeChunkRuleReqVO {
  knowledgeId: number // 知识库编号（按该库的解析配置解析）
  url: string // 文档 URL
  fileType?: string // 文件格式
}

/** AI 知识库智能分段调用预估 Response VO */
export interface AiKnowledgeChunkSplitEstimateRespVO {
  estimatedModelCalls: number // 预计调用分段模型的次数；非智能分段为 0
}

/** AI 知识库召回测试 Request VO：searchConfig 全部可空，逐字段回落到库配置 */
export interface AiKnowledgeChunkSearchReqVO {
  knowledgeId: number // 知识库编号
  content: string // 内容
  searchConfig?: AiKnowledgeSearchConfig // 本次检索参数
  rerankModelId?: number // 本次使用的重排模型编号，空值使用库配置
  retrievalMode?: string // 本次使用的检索模式（不保存到库配置），空值使用库配置
}

/** AI 知识库召回测试的邻近分段 */
export interface AiKnowledgeChunkSearchNeighbor {
  chunkId: number // 分段编号
  sort?: number // 文档内排序
  content: string // 内容
}

/** AI 知识库召回测试的图片证据 */
export interface AiKnowledgeChunkSearchImage {
  id: number // 图片编号
  url: string // 临时访问地址
  pageNo?: number // 页码
  caption?: string // 图注
  figureNo?: string // 图号
  figureTitle?: string // 图题
  sectionTitle?: string // 章节
  ocrText?: string // OCR 文本
}

/** AI 知识库召回测试的命中结果 */
export interface AiKnowledgeChunkSearchItem {
  chunkId: number // 分段编号
  documentId: number // 文档编号
  documentName?: string // 文档名称
  knowledgeId: number // 知识库编号
  sort?: number // 文档内排序
  paragraphIndex?: number // 原文段落序号
  source?: number // 来源：10 TEXT；20 IMAGE
  content: string // 分段内容
  contentLength?: number // 内容长度
  tokens?: number // Token 数
  score?: number // 最终排序分：重排分 > 融合分 > 向量/全文分
  vectorScore?: number // 向量相似度
  vectorRank?: number // 向量路名次
  keywordScore?: number // 全文（BM25）分
  keywordRank?: number // 全文路名次
  fusedScore?: number // 融合分
  rerankScore?: number // 重排分
  route?: string // 命中路由：VECTOR / KEYWORD / BOTH
  neighborBefore?: AiKnowledgeChunkSearchNeighbor[] // 前置邻近分段
  neighborAfter?: AiKnowledgeChunkSearchNeighbor[] // 后置邻近分段
  images?: AiKnowledgeChunkSearchImage[] // 图片证据（命中图片分段时）
}

/** AI 知识库召回测试实际生效的参数 */
export interface AiKnowledgeChunkSearchEffective {
  retrievalMode?: string // 请求的检索模式：本次覆盖值或库配置
  searchConfig: AiKnowledgeSearchConfig // 检索配置（补全后）
  rerankModelId?: number // 重排模型编号
}

/** AI 知识库召回测试的诊断信息 */
export interface AiKnowledgeChunkSearchDiagnostics {
  vectorCount?: number // 向量路命中数
  keywordCount?: number // 全文路命中数
  fusedCount?: number // 融合后条数
  rerankCount?: number // 重排条数
  costMs?: {
    embeddingAndVector?: number
    keyword?: number
    fusion?: number
    rerank?: number
    neighbor?: number
    total?: number
  } // 阶段耗时，单位毫秒
}

/** AI 知识库召回测试 Response VO */
export interface AiKnowledgeChunkSearchRespVO {
  mode: string // 本次实际执行的检索模式：混合模式单路失败时为成功的那一路
  degraded: boolean // 是否发生降级
  degradeReasons?: string[] // 降级原因
  effective?: AiKnowledgeChunkSearchEffective // 实际生效的参数
  diagnostics?: AiKnowledgeChunkSearchDiagnostics // 诊断信息
  list: AiKnowledgeChunkSearchItem[] // 命中结果
}

/** AI 知识库召回对比的失败结果（前端转换，非后端 VO） */
export interface AiKnowledgeChunkSearchFailure {
  failed: true
  code: number
  msg: string
}

/** 获得知识库分段分页 */
export const getKnowledgeChunkPage = async (params: AiKnowledgeChunkPageReqVO) => {
  return await request.get<PageResult<AiKnowledgeChunkRespVO[]>>({
    url: '/ai1/knowledge/chunk/page',
    params
  })
}

/** 获得知识库分段 */
export const getKnowledgeChunk = async (id: number) => {
  return await request.get<AiKnowledgeChunkRespVO>({ url: '/ai1/knowledge/chunk/get?id=' + id })
}

/** 删除知识库分段 */
export const deleteKnowledgeChunk = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/knowledge/chunk/delete?id=' + id })
}

/** 创建知识库分段 */
export const createKnowledgeChunk = async (data: AiKnowledgeChunkSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/knowledge/chunk/create', data })
}

/** 更新知识库分段 */
export const updateKnowledgeChunk = async (data: AiKnowledgeChunkSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/knowledge/chunk/update', data })
}

/** 更新知识库分段状态 */
export const updateKnowledgeChunkStatus = async (data: AiKnowledgeChunkUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/ai1/knowledge/chunk/update-status', data })
}

/** 分段预览：导入第二步，智能分段会调用模型 */
export const splitContent = async (data: AiKnowledgeChunkSplitReqVO) => {
  return await request.post<AiKnowledgeChunkRespVO[]>({ url: '/ai1/knowledge/chunk/split', data })
}

/** 智能分段预计调用模型次数：只解析，不调用模型；非智能分段为 0 */
export const estimateSplitCalls = async (data: AiKnowledgeChunkSplitReqVO) => {
  return await request.post<AiKnowledgeChunkSplitEstimateRespVO>({
    url: '/ai1/knowledge/chunk/split-estimate',
    data
  })
}

/** 召回测试 */
export const searchKnowledgeChunk = async (data: AiKnowledgeChunkSearchReqVO) => {
  return await request.post<AiKnowledgeChunkSearchRespVO>({
    url: '/ai1/knowledge/chunk/search',
    data
  })
}

/** 召回对比：同一问题按指定检索模式检索；业务失败不弹全局提示，返回 { failed, msg } 供页面就地展示 */
export const searchKnowledgeChunkForCompare = async (data: AiKnowledgeChunkSearchReqVO) => {
  return await request.post<AiKnowledgeChunkSearchRespVO | AiKnowledgeChunkSearchFailure>({
    url: '/ai1/knowledge/chunk/search',
    data,
    requestKey: `/ai1/knowledge/chunk/search#compare-${data.retrievalMode}`,
    transformResponse: [toCompareResponse]
  })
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
