import request from '@/config/axios'

/** AI MCP 分页 Request VO */
export interface AiMcpPageReqVO extends PageParam {
  name?: string // 名称，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举
  publicStatus?: boolean // 是否公开
  userId?: number // 所有者编号；【我的】接口由后端填充，不传
}

/** AI MCP 工具 */
export interface AiMcpTool {
  name: string // 工具名称
  title?: string // 工具标题
  description?: string // 工具描述
  inputSchema?: Record<string, any> // 入参 JSON Schema
}

/** AI MCP 新增/修改 Request VO */
export interface AiMcpSaveReqVO {
  id?: number // 编号
  name?: string // 名称
  transport?: string // 传输方式，参见 AiMcpTransportEnum 枚举
  url?: string // 服务地址
  headers?: Record<string, string> // 请求头
  config?: string // MCP 配置
  status?: number // 状态，参见 CommonStatusEnum 枚举
  description?: string // 描述
  requestTimeoutMs?: number // 请求超时时间，单位：毫秒
  allowedTools?: string[] // 允许使用的工具；null 表示不修改，[] 表示清空
  confirmTools?: string[] // 调用前需要用户确认的工具名称，必须在允许使用的工具内
}

/** AI MCP Response VO */
export interface AiMcpRespVO {
  id: number // 编号
  name: string // 名称
  transport: string // 传输方式，参见 AiMcpTransportEnum 枚举
  url?: string // 服务地址
  headers?: Record<string, string> // 请求头
  config?: string // MCP 配置
  status: number // 状态，参见 CommonStatusEnum 枚举
  description?: string // 描述
  requestTimeoutMs?: number // 请求超时时间，单位：毫秒
  allowedTools?: string[] // 允许使用的工具，为空表示没有勾选任何工具
  confirmTools?: string[] // 调用前需要用户确认的工具名称，必须在允许使用的工具内
  toolSchemas?: AiMcpTool[] // 工具快照：最近一次测试连接发现的工具
  userId?: number // 所有者编号
  publicStatus?: boolean // 是否公开到市场（仅控制台使用，用户侧不展示）
  agentNames?: string[] // 引用的 Agent 名称
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** AI MCP 测试连接 Request VO：只含连接字段 */
export interface AiMcpTestReqVO {
  transport: string // 传输方式，参见 AiMcpTransportEnum 枚举
  url?: string // 服务地址
  headers?: Record<string, string> // 请求头
  config?: string // MCP 配置
  requestTimeoutMs?: number // 请求超时时间，单位：毫秒
}

/** AI MCP 连通测试 Response VO */
export interface AiMcpConnectRespVO {
  connectable: boolean // 是否连通
  serverName?: string // 服务名称
  serverVersion?: string // 服务版本
  instructions?: string // 服务说明
  toolCount: number // 可用工具数量
  elapsedMs: number // 测试耗时，单位：毫秒
  message: string // 测试过程描述
  tools?: AiMcpTool[] // 可用工具明细
}

/** 查询 MCP 分页：不含请求头、环境变量 */
export const getMcpPage = async (params: AiMcpPageReqVO) => {
  return await request.get<PageResult<AiMcpRespVO>>({ url: '/ai1/mcp/page', params })
}

/** 查询【我的】MCP 分页 */
export const getMcpMyPage = async (params: AiMcpPageReqVO) => {
  return await request.get<PageResult<AiMcpRespVO>>({ url: '/ai1/mcp/my-page', params })
}

/** 查询 MCP 市场分页：不含连接配置 */
export const getMcpMarketPage = async (params: AiMcpPageReqVO) => {
  return await request.get<PageResult<AiMcpRespVO>>({ url: '/ai1/mcp/market-page', params })
}

/** 查询 MCP：不含请求头、环境变量 */
export const getMcp = async (id: number) => {
  return await request.get<AiMcpRespVO>({ url: '/ai1/mcp/get?id=' + id })
}

/** 查询【我的】MCP */
export const getMcpMy = async (id: number) => {
  return await request.get<AiMcpRespVO>({ url: '/ai1/mcp/get-my?id=' + id })
}

/** 查询可用 MCP 精简列表 */
export const getSimpleMcpList = async () => {
  return await request.get<AiMcpRespVO[]>({ url: '/ai1/mcp/simple-list' })
}

/** 新增【我的】MCP */
export const createMcpMy = async (data: AiMcpSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/mcp/create-my', data })
}

/** 更新【我的】MCP：完整表单，或仅传 { id, allowedTools } 只更新允许的工具 */
export const updateMcpMy = async (data: AiMcpSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/mcp/update-my', data })
}

/** 上架、下架 MCP 市场 */
export const updateMcpPublicStatus = async (id: number, publicStatus: boolean) => {
  return await request.put<boolean>({
    url: '/ai1/mcp/update-public-status',
    params: { id, publicStatus }
  })
}

/** 删除【我的】MCP */
export const deleteMcpMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/mcp/delete-my?id=' + id })
}

/** 按表单连接配置测试 MCP 连通：不保存配置、不刷新工具快照 */
export const testMcp = async (data: AiMcpTestReqVO) => {
  return await request.post<AiMcpConnectRespVO>({ url: '/ai1/mcp/test-connect', data })
}
