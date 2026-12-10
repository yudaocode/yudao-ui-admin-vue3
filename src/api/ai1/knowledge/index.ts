import request from '@/config/axios'

/** AI 知识库的分页 Request VO */
export interface AiKnowledgePageReqVO extends PageParam {
  name?: string // 知识库名称，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举
  publicStatus?: boolean // 是否公开
  userId?: number // 创建者编号；【我的】接口由后端填充，不传
  createTime?: string[] // 创建时间
}

/** AI 知识库检索配置 */
export interface AiKnowledgeSearchConfig {
  topK?: number // 返回数量
  similarityThreshold?: number // 相似度阈值，0 表示不过滤
  neighborChunkCount?: number // 相邻上下文段数，前后各 N 段
  recallCandidateCount?: number // 每路召回候选上限
  fusionStrategy?: number // 融合策略：1 RRF；2 WEIGHTED_SUM
  rrfK?: number // RRF K
  denseWeight?: number // 向量权重
  rerankCandidateCount?: number // 重排候选数
}

/** AI 知识库解析配置 */
export interface AiKnowledgeParseConfig {
  engine?: number // 解析引擎：1 BUILTIN；2 DOCLING
  ocrEnabled?: boolean // 扫描页 OCR（仅 Docling）
  tableStructureEnabled?: boolean // 表格结构识别（仅 Docling）
  imageExtractEnabled?: boolean // 提取图片
  imageOcrEnabled?: boolean // 图片文字识别
}

/** AI 知识库去重配置 */
export interface AiKnowledgeDedupConfig {
  strategy?: number // 去重策略：0 不判重；1 按文件名；2 按内容；3 按文件名或内容
  action?: number // 冲突动作：0 拒绝；1 跳过；2 覆盖
}

/** AI 知识库新增/修改 Request VO */
export interface AiKnowledgeSaveReqVO {
  id?: number // 编号
  name: string // 知识库名称
  description?: string // 知识库描述
  avatar?: string // 头像
  embeddingModelId: number // 向量模型编号
  rerankModelId?: number // 重排模型编号
  ocrModelId?: number // 图片 OCR 模型编号
  retrievalMode: string // 检索模式，参见 AiKnowledgeRetrievalModeEnum 枚举
  status: number // 状态，参见 CommonStatusEnum 枚举
  searchConfig: AiKnowledgeSearchConfig // 检索配置
  parseConfig?: AiKnowledgeParseConfig // 解析配置
  dedupConfig?: AiKnowledgeDedupConfig // 去重配置
}

/** AI 知识库 Response VO */
export interface AiKnowledgeRespVO {
  id: number // 编号
  name: string // 知识库名称
  description?: string // 知识库描述
  avatar?: string // 头像
  status: number // 状态，参见 CommonStatusEnum 枚举
  userId?: number // 创建者编号
  ownerName?: string // 所有者昵称（控制台）
  publicStatus?: boolean // 是否公开到市场（仅控制台使用）
  embeddingModelId: number // 向量模型编号
  embeddingModel?: string // 向量模型标识
  embeddingModelName?: string // 向量模型名称
  rerankModel?: string // 重排模型标识快照
  rerankModelId?: number // 重排模型编号
  ocrModelId?: number // 图片 OCR 模型编号
  retrievalMode: string // 检索模式，参见 AiKnowledgeRetrievalModeEnum 枚举
  searchIndexStatus?: number // 全文索引状态（只读），参见 AiKnowledgeSearchIndexStatusEnum 枚举
  searchConfig?: AiKnowledgeSearchConfig // 检索配置
  parseConfig?: AiKnowledgeParseConfig // 解析配置
  dedupConfig?: AiKnowledgeDedupConfig // 去重配置
  documentCount?: number // 文档数
  chunkCount?: number // 分段数
  agentNames?: string[] // 引用的 Agent 名称（控制台展示）
  agentCount?: number // 引用的 Agent 数
  createTime: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** AI 知识库更新检索配置（召回测试“保存为库配置”）Request VO */
export interface AiKnowledgeUpdateSearchConfigReqVO {
  id: number // 编号
  searchConfig: AiKnowledgeSearchConfig // 检索配置，逐字段合并
  rerankModelId?: number | null // 重排模型编号，为空表示关闭重排
}

/** 查询知识库分页（控制台） */
export const getKnowledgePage = async (params: AiKnowledgePageReqVO) => {
  return await request.get<PageResult<AiKnowledgeRespVO[]>>({ url: '/ai1/knowledge/page', params })
}

/** 查询【我的】知识库分页 */
export const getKnowledgeMyPage = async (params: AiKnowledgePageReqVO) => {
  return await request.get<PageResult<AiKnowledgeRespVO[]>>({
    url: '/ai1/knowledge/my-page',
    params
  })
}

/** 查询知识库市场分页：只返回摘要 */
export const getKnowledgeMarketPage = async (params: AiKnowledgePageReqVO) => {
  return await request.get<PageResult<AiKnowledgeRespVO[]>>({
    url: '/ai1/knowledge/market-page',
    params
  })
}

/** 查询知识库 */
export const getKnowledge = async (id: number) => {
  return await request.get<AiKnowledgeRespVO>({ url: '/ai1/knowledge/get?id=' + id })
}

/** 新增【我的】知识库 */
export const createKnowledgeMy = async (data: AiKnowledgeSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/knowledge/create-my', data })
}

/** 更新【我的】知识库 */
export const updateKnowledgeMy = async (data: AiKnowledgeSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/knowledge/update-my', data })
}

/** 上架、下架知识库市场 */
export const updateKnowledgePublicStatus = async (id: number, publicStatus: boolean) => {
  return await request.put<boolean>({
    url: '/ai1/knowledge/update-public-status',
    params: { id, publicStatus }
  })
}

/** 删除【我的】知识库 */
export const deleteKnowledgeMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/knowledge/delete-my?id=' + id })
}

/** 更新【我的】知识库检索配置：保存为库配置（searchConfig 逐字段合并；rerankModelId 为空表示关闭重排） */
export const updateKnowledgeSearchConfig = async (data: AiKnowledgeUpdateSearchConfigReqVO) => {
  return await request.put<boolean>({ url: '/ai1/knowledge/update-search-config', data })
}

/** 重建【我的】知识库全文索引：异步执行 */
export const rebuildKnowledgeIndex = async (id: number) => {
  return await request.post<boolean>({ url: '/ai1/knowledge/rebuild-index?id=' + id })
}

/** 查询可用知识库精简列表 */
export const getSimpleKnowledgeList = async () => {
  return await request.get<AiKnowledgeRespVO[]>({ url: '/ai1/knowledge/simple-list' })
}
