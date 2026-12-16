import request from '@/config/axios'
// TODO @AI：感觉不太符合 agents md 的代码风格噢；

/** AI 工具信息 */
export interface Tool {
  id?: number // 编号
  code: string // 工具标识：模型调用时的函数名，租户内唯一
  name: string // 名称
  description: string // 描述：告诉模型何时调用
  category?: string // 分类
  type: number // 脚本类型，参见 AiScriptTypeEnum
  inputSchema?: string // 入参 JSON Schema
  outputSchema?: string // 出参 JSON Schema
  beanName?: string // 内置工具的 Bean 名称
  scriptCode?: string // 脚本代码
  needConfirm: boolean // 调用前是否需要用户确认
  status: number // 状态
  version?: string // 版本号
  userId?: number // 所有者编号
  publicStatus?: boolean // 是否公开到市场（仅控制台使用，用户侧不展示）
  agentNames?: string[] // 引用的 Agent 名称
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** AI 工具试运行结果 */
export interface ToolTestResult {
  success: boolean // 是否执行成功
  result?: string // 执行结果；失败时为错误信息
  elapsedMs: number // 耗时，单位：毫秒
}

// AI 工具 API
export const ToolApi = {
  // 查询工具分页（控制台）：不含脚本代码
  getToolPage: async (params: any) => {
    return await request.get({ url: `/ai1/tool/page`, params })
  },

  // 查询我的工具分页
  getToolMyPage: async (params: any) => {
    return await request.get({ url: `/ai1/tool/my-page`, params })
  },

  // 查询工具市场分页：不含脚本代码
  getToolMarketPage: async (params: any) => {
    return await request.get({ url: `/ai1/tool/market-page`, params })
  },

  // 查询工具详情（控制台）：含脚本代码，便于公开前审核
  getTool: async (id: number): Promise<Tool> => {
    return await request.get({ url: `/ai1/tool/get?id=` + id })
  },

  // 查询我的工具详情
  getToolMy: async (id: number): Promise<Tool> => {
    return await request.get({ url: `/ai1/tool/get-my?id=` + id })
  },

  // 查询当前用户可用的工具精简列表
  getToolSimpleList: async (): Promise<Tool[]> => {
    return await request.get({ url: `/ai1/tool/simple-list` })
  },

  // 查询可选的内置工具 Bean 名称
  getToolBeanNameList: async (): Promise<string[]> => {
    return await request.get({ url: `/ai1/tool/bean-name-list` })
  },

  // 新增我的工具
  createToolMy: async (data: Tool) => {
    return await request.post({ url: `/ai1/tool/create-my`, data })
  },

  // 修改我的工具
  updateToolMy: async (data: Tool) => {
    return await request.put({ url: `/ai1/tool/update-my`, data })
  },

  // 删除我的工具
  deleteToolMy: async (id: number) => {
    return await request.delete({ url: `/ai1/tool/delete-my?id=` + id })
  },

  // 试运行我的工具：按已保存的配置执行
  testToolMy: async (id: number, args?: string): Promise<ToolTestResult> => {
    return await request.post({ url: `/ai1/tool/test-my`, data: { id, arguments: args } })
  },

  // 上架/下架工具到市场（控制台）
  updateToolPublicStatus: async (id: number, publicStatus: boolean) => {
    return await request.put({
      url: `/ai1/tool/update-public-status`,
      params: { id, publicStatus }
    })
  }
}
