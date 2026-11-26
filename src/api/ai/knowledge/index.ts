import request from '@/config/axios'

// AI 知识库：检索配置
export interface KnowledgeSearchConfig {
  topK?: number // 返回数量
  similarityThreshold?: number // 相似度阈值，0 表示不过滤
  neighborChunkCount?: number // 相邻上下文段数，前后各 N 段
  recallCandidateCount?: number // 每路召回候选上限
  fusionStrategy?: number // 融合策略：1 RRF；2 WEIGHTED_SUM
  rrfK?: number // RRF K
  denseWeight?: number // 向量权重
  rerankCandidateCount?: number // 重排候选数
}

// AI 知识库：解析配置
export interface KnowledgeParseConfig {
  engine?: number // 解析引擎：1 BUILTIN；2 DOCLING
  ocrEnabled?: boolean // 扫描页 OCR（仅 Docling）
  tableStructureEnabled?: boolean // 表格结构识别（仅 Docling）
  imageExtractEnabled?: boolean // 提取图片
  imageOcrEnabled?: boolean // 图片文字识别
}

// AI 知识库：去重配置
export interface KnowledgeDedupConfig {
  strategy?: number // 去重策略：0 不判重；1 按文件名；2 按内容；3 按文件名或内容
  action?: number // 冲突动作：0 拒绝；1 跳过；2 覆盖
}

// AI 知识库 VO
export interface KnowledgeVO {
  id?: number // 编号
  name: string // 知识库名称
  description?: string // 知识库描述
  avatar?: string // 头像
  status?: number // 状态
  userId?: number // 创建者编号
  ownerName?: string // 所有者昵称（控制台）
  publicStatus?: boolean // 是否公开到市场（仅控制台使用）
  embeddingModelId?: number // 向量模型编号
  embeddingModel?: string // 向量模型标识
  embeddingModelName?: string // 向量模型名称
  rerankModel?: string // 重排模型标识快照
  rerankModelId?: number // 重排模型编号
  ocrModelId?: number // 图片 OCR 模型编号
  retrievalMode?: string // 检索模式：VECTOR / KEYWORD / HYBRID
  searchIndexStatus?: number // 全文索引状态（只读）：0 未构建；10 构建中；20 就绪；30 失败
  searchConfig?: KnowledgeSearchConfig // 检索配置
  parseConfig?: KnowledgeParseConfig // 解析配置
  dedupConfig?: KnowledgeDedupConfig // 去重配置
  documentCount?: number // 文档数
  chunkCount?: number // 分段数
  agentNames?: string[] // 引用的 Agent 名称
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

// AI 知识库市场摘要 VO（只含摘要白名单）
export interface KnowledgeMarketVO {
  id: number
  name: string
  description?: string
  avatar?: string
  userId: number
  ownerName?: string
  retrievalMode?: string
  embeddingModelName?: string
  documentCount?: number
  chunkCount?: number
  agentCount?: number
  updateTime?: Date
}

// AI Docling 服务状态
export interface KnowledgeDoclingStatusVO {
  enabled?: boolean
  available?: boolean
  version?: string
  costMillis?: number
  failureType?: string
  failureMessage?: string
  apiKeyConfigured?: boolean
  apiKeyLast4?: string
  checkTime?: string
}

// AI 知识库 API
export const KnowledgeApi = {
  // 查询知识库分页（控制台）
  getKnowledgePage: async (params: any) => {
    return await request.get({ url: `/ai/knowledge/page`, params })
  },

  // 查询我的知识库分页
  getKnowledgeMyPage: async (params: any) => {
    return await request.get({ url: `/ai/knowledge/my-page`, params })
  },

  // 查询知识库市场分页
  getKnowledgeMarketPage: async (params: any) => {
    return await request.get({ url: `/ai/knowledge/market-page`, params })
  },

  // 查询知识库详情
  getKnowledge: async (id: number): Promise<KnowledgeVO> => {
    return await request.get({ url: `/ai/knowledge/get?id=` + id })
  },

  // 新增我的知识库
  createKnowledgeMy: async (data: KnowledgeVO) => {
    return await request.post({ url: `/ai/knowledge/create-my`, data })
  },

  // 修改我的知识库
  updateKnowledgeMy: async (data: KnowledgeVO) => {
    return await request.put({ url: `/ai/knowledge/update-my`, data })
  },

  // 公开/下架知识库（控制台）
  updateKnowledgePublicStatus: async (id: number, publicStatus: boolean) => {
    return await request.put({
      url: `/ai/knowledge/update-public-status`,
      params: { id, publicStatus }
    })
  },

  // 删除我的知识库
  deleteKnowledgeMy: async (id: number) => {
    return await request.delete({ url: `/ai/knowledge/delete-my?id=` + id })
  },

  // 召回测试：保存为库配置（searchConfig 逐字段合并；rerankModelId 为空表示关闭重排）
  updateKnowledgeSearchConfig: async (data: {
    id: number
    searchConfig: KnowledgeSearchConfig
    rerankModelId?: number | null
  }) => {
    return await request.put({ url: `/ai/knowledge/update-search-config`, data })
  },

  // 重建向量与全文索引（异步）
  rebuildKnowledgeIndex: async (id: number) => {
    return await request.post({ url: `/ai/knowledge/rebuild-index?id=` + id })
  },

  // 获得 Docling 缓存状态（不发起探测）
  getDoclingStatus: async (): Promise<KnowledgeDoclingStatusVO> => {
    return await request.get({ url: `/ai/knowledge/docling/get-status` })
  },
  // 检查 Docling 服务连接
  checkDocling: async (): Promise<KnowledgeDoclingStatusVO> => {
    return await request.get({ url: `/ai/knowledge/docling/check` })
  },

  // 获取当前用户可用的知识库简单列表
  getKnowledgeSimpleList: async (): Promise<KnowledgeVO[]> => {
    return await request.get({ url: `/ai/knowledge/simple-list` })
  },

  // 获取控制台知识库简单列表（需要 ai:agent:query 权限）
  getKnowledgeConsoleSimpleList: async (): Promise<KnowledgeVO[]> => {
    return await request.get({ url: `/ai/knowledge/console-simple-list` })
  }
}

// TODO @AI：按照别的模块，是不是要拆分下 ts 噢？另外，不用兼容旧的方法名哈。我们是个新项目！你可以认为；