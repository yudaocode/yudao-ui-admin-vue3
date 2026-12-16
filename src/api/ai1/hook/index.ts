import request from '@/config/axios'

/** AI Hook 信息 */
export interface Hook {
  id?: number // 编号
  name: string // Hook 名称
  type?: number // 脚本类型，参见 AiScriptTypeEnum，只支持 BEAN、GROOVY
  description?: string // 说明
  className?: string // 内置 Hook 的类全名
  scriptCode?: string // 自定义 Hook 的 Groovy 脚本；分页、精简列表不返回
  status: number // 状态
  agentCount?: number // 选用它的 Agent 数量；只有分页返回
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

// AI Hook API
export const HookApi = {
  // 查询 Hook 分页（控制台）
  getHookPage: async (params: any) => {
    return await request.get({ url: `/ai1/hook/page`, params })
  },

  // 查询 Hook 详情（控制台）
  getHook: async (id: number): Promise<Hook> => {
    return await request.get({ url: `/ai1/hook/get?id=` + id })
  },

  // 查询已开启的 Hook 精简列表（Agent 表单使用，不含脚本代码）
  getHookSimpleList: async (): Promise<Hook[]> => {
    return await request.get({ url: `/ai1/hook/simple-list` })
  },

  // 新增自定义 Hook
  createHook: async (data: Hook) => {
    return await request.post({ url: `/ai1/hook/create`, data })
  },

  // 修改自定义 Hook
  updateHook: async (data: Hook) => {
    return await request.put({ url: `/ai1/hook/update`, data })
  },

  // 开启、停用 Hook
  updateHookStatus: async (id: number, status: number) => {
    return await request.put({ url: `/ai1/hook/update-status`, params: { id, status } })
  },

  // 删除自定义 Hook
  deleteHook: async (id: number) => {
    return await request.delete({ url: `/ai1/hook/delete?id=` + id })
  }
}
