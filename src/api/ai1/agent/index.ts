import request from '@/config/axios'

/** AI Agent 分页 Request VO */
export interface AiAgentPageReqVO extends PageParam {
  name?: string // 名称，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举
  category?: number // 分类，参见 ai1_agent_category 字典
  publicStatus?: boolean // 是否公开
  userId?: number // 创建者用户编号；【我的】接口由后端填充，不传
}

/** AI Agent 新增/修改（我的）Request VO */
export interface AiAgentSaveReqVO {
  id?: number // 编号
  name: string // 名称
  description?: string // 描述
  avatar?: string // 头像
  category: number // 分类，参见 ai1_agent_category 字典
  sort?: number // 排序
  providerId: number // 模型供应商编号
  modelId: number // 对话模型编号
  systemPrompt?: string // 系统指令
  temperature?: number // 温度参数
  maxTokens?: number // 单条回复的最大 Token 数量
  welcomeMessage?: string // 欢迎语
  presetQuestions?: string[] // 预设问题
  skillEnabled?: boolean // 是否启用 SKILL
  skillIds?: number[] // SKILL 编号集合
  mcpEnabled?: boolean // 是否启用 MCP
  mcpIds?: number[] // MCP 编号集合
  knowledgeEnabled?: boolean // 是否启用知识库
  knowledgeBaseIds?: number[] // 知识库编号集合
  webSearchEnabled?: boolean // 是否启用联网搜索
  memoryEnabled?: boolean // 是否开启长期记忆
  subAgentEnabled?: boolean // 是否启用子 Agent
  subAgentIds?: number[] // 子 Agent 编号集合
  sandboxConfigId?: number // 沙箱配置编号，为空表示不使用沙箱
}

/** AI Agent Response VO */
export interface AiAgentRespVO {
  id: number // 编号
  code?: string // 内置 Agent 标识，普通 Agent 为空；只读，保存时后端不接收
  name: string // 名称
  description?: string // 描述
  avatar?: string // 头像
  userId?: number // 创建者用户编号，为空表示管理后台创建
  category?: number // 分类，参见 ai1_agent_category 字典
  sort?: number // 排序
  publicStatus?: boolean // 是否公开
  providerId: number // 模型供应商编号
  providerName?: string // 模型供应商名称
  modelId: number // 对话模型编号
  modelName?: string // 对话模型名称
  systemPrompt?: string // 系统指令
  temperature?: number // 温度参数
  maxTokens?: number // 单条回复的最大 Token 数量
  welcomeMessage?: string // 欢迎语
  presetQuestions?: string[] // 预设问题
  skillEnabled?: boolean // 是否启用 SKILL
  skillIds?: number[] // SKILL 编号集合
  mcpEnabled?: boolean // 是否启用 MCP
  mcpIds?: number[] // MCP 编号集合
  knowledgeEnabled?: boolean // 是否启用知识库
  knowledgeBaseIds?: number[] // 知识库编号集合
  webSearchEnabled?: boolean // 是否启用联网搜索
  memoryEnabled?: boolean // 是否开启长期记忆
  subAgentEnabled?: boolean // 是否启用子 Agent
  subAgentIds?: number[] // 子 Agent 编号集合
  sandboxConfigId?: number // 沙箱配置编号，为空表示不使用沙箱
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** AI Agent 草稿生成 Request VO */
export interface AiAgentDraftGenerateReqVO {
  description: string // 需求描述
  modelId?: number // 对话模型编号
}

/** AI Agent 草稿 Response VO：只用于填充未保存的表单 */
export interface AiAgentDraftRespVO {
  name: string // 名称
  description: string // 描述
  systemPrompt: string // 系统指令
  welcomeMessage?: string // 欢迎语
  presetQuestions?: string[] // 预设问题
}

/** AI Agent 修改状态 Request VO */
export interface AiAgentUpdateStatusReqVO {
  id: number // 编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 查询【我的】Agent 分页 */
export const getAgentMyPage = async (params: AiAgentPageReqVO) => {
  return await request.get<PageResult<AiAgentRespVO[]>>({ url: '/ai1/agent/my-page', params })
}

/** 查询【我的】Agent */
export const getAgentMy = async (id: number) => {
  return await request.get<AiAgentRespVO>({ url: '/ai1/agent/get-my?id=' + id })
}

/** 新增【我的】Agent */
export const createAgentMy = async (data: AiAgentSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/agent/create-my', data })
}

/** 更新【我的】Agent */
export const updateAgentMy = async (data: AiAgentSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/agent/update-my', data })
}

/** 删除【我的】Agent */
export const deleteAgentMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/agent/delete-my?id=' + id })
}

/**
 * 根据描述生成 Agent 草稿：整份一次返回，只用于填充未保存的表单，不落库；
 * signal 用于关闭弹窗时丢弃进行中的请求，取消不弹出错误提示
 */
export const generateAgentDraft = async (
  data: AiAgentDraftGenerateReqVO,
  signal?: AbortSignal
) => {
  return await request.post<AiAgentDraftRespVO>({
    url: '/ai1/agent/generate-draft',
    data,
    timeout: 120000,
    signal,
    silentCancel: true
  })
}

/** 查询 Agent 市场分页 */
export const getAgentMarketPage = async (params: AiAgentPageReqVO) => {
  return await request.get<PageResult<AiAgentRespVO[]>>({ url: '/ai1/agent/market-page', params })
}

/** 查询可用 Agent 精简列表 */
export const getSimpleAgentList = async () => {
  return await request.get<AiAgentRespVO[]>({ url: '/ai1/agent/simple-list' })
}

/** 查询 Agent 分页 */
export const getAgentPage = async (params: AiAgentPageReqVO) => {
  return await request.get<PageResult<AiAgentRespVO[]>>({ url: '/ai1/agent/page', params })
}

/** 查询 Agent 精简列表（控制台）：同租户全部 Agent，只返回编号、名称、头像；status 为空时不过滤 */
export const getAgentAdminSimpleList = async (status?: number) => {
  return await request.get<AiAgentRespVO[]>({
    url: '/ai1/agent/admin-simple-list',
    params: { status }
  })
}

/** 更新 Agent 状态 */
export const updateAgentStatus = async (id: number, status: number) => {
  const data: AiAgentUpdateStatusReqVO = { id, status }
  return await request.put<boolean>({ url: '/ai1/agent/update-status', data })
}

/** 上架、下架 Agent 市场 */
export const updateAgentPublicStatus = async (id: number, publicStatus: boolean) => {
  return await request.put<boolean>({
    url: '/ai1/agent/update-public-status',
    params: { id, publicStatus }
  })
}
