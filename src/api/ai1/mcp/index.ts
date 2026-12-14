import request from '@/config/axios'

/** AI MCP 信息 */
export interface Mcp {
  id?: number // 编号
  name: string // 名称
  transport: string // 传输方式，参见 AiMcpTransportEnum
  url?: string // 服务地址
  headers?: Record<string, string> // 请求头
  config?: string // MCP 配置
  status: number // 状态
  description?: string // 描述
  requestTimeoutMs?: number // 请求超时时间，单位：毫秒
  allowedTools?: string[] // 允许使用的工具，为空表示没有勾选任何工具
  confirmTools?: string[] // 调用前需要用户确认的工具（工具名称），必须在允许使用的工具内
  toolSchemas?: McpTool[] // 工具快照：最近一次测试连接发现的工具
  userId?: number // 所有者编号
  publicStatus?: boolean // 是否公开到市场（仅控制台使用，用户侧不展示）
  agentNames?: string[] // 引用的 Agent 名称
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** AI MCP 测试连接请求：只含连接字段 */
export interface McpTestReqVO {
  transport: string // 传输方式，参见 AiMcpTransportEnum
  url?: string // 服务地址
  headers?: Record<string, string> // 请求头
  config?: string // MCP 配置
  requestTimeoutMs?: number // 请求超时时间，单位：毫秒
}

/** AI MCP 工具信息 */
export interface McpTool {
  name: string // 工具名称
  title?: string // 工具标题
  description?: string // 工具描述
  inputSchema?: Record<string, any> // 入参 JSON Schema
}

/** AI MCP 连通测试结果 */
export interface McpConnect {
  connectable: boolean // 是否连通
  serverName?: string // 服务名称
  serverVersion?: string // 服务版本
  instructions?: string // 服务说明
  toolCount: number // 可用工具数量
  elapsedMs: number // 测试耗时，单位：毫秒
  message: string // 测试过程描述
  tools?: McpTool[] // 可用工具明细
}

// AI MCP API
export const McpApi = {
  // 查询 MCP 分页（控制台）：不含请求头、环境变量
  getMcpPage: async (params: any) => {
    return await request.get({ url: `/ai1/mcp/page`, params })
  },

  // 查询我的 MCP 分页
  getMcpMyPage: async (params: any) => {
    return await request.get({ url: `/ai1/mcp/my-page`, params })
  },

  // 查询 MCP 市场分页：不含连接配置
  getMcpMarketPage: async (params: any) => {
    return await request.get({ url: `/ai1/mcp/market-page`, params })
  },

  // 查询 MCP 详情（控制台）：不含请求头、环境变量
  getMcp: async (id: number): Promise<Mcp> => {
    return await request.get({ url: `/ai1/mcp/get?id=` + id })
  },

  // 查询我的 MCP 详情
  getMcpMy: async (id: number): Promise<Mcp> => {
    return await request.get({ url: `/ai1/mcp/get-my?id=` + id })
  },

  // 查询当前用户可用的 MCP 精简列表
  getMcpSimpleList: async (): Promise<Mcp[]> => {
    return await request.get({ url: `/ai1/mcp/simple-list` })
  },

  // 新增我的 MCP
  createMcpMy: async (data: Mcp) => {
    return await request.post({ url: `/ai1/mcp/create-my`, data })
  },

  // 修改我的 MCP：完整表单，或仅传 { id, allowedTools } 只更新允许的工具
  updateMcpMy: async (data: Partial<Mcp>) => {
    return await request.put({ url: `/ai1/mcp/update-my`, data })
  },

  // 上架/下架 MCP 到市场（控制台）
  updateMcpPublicStatus: async (id: number, publicStatus: boolean) => {
    return await request.put({
      url: `/ai1/mcp/update-public-status`,
      params: { id, publicStatus }
    })
  },

  // 删除我的 MCP
  deleteMcpMy: async (id: number) => {
    return await request.delete({ url: `/ai1/mcp/delete-my?id=` + id })
  },

  // 按表单连接配置测试我的 MCP 连通：不保存配置、不刷新工具快照（新增、编辑弹窗使用）
  testMcp: async (data: McpTestReqVO): Promise<McpConnect> => {
    return await request.post({ url: `/ai1/mcp/test-connect`, data })
  }
}
