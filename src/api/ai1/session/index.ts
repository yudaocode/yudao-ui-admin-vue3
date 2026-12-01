import request from '@/config/axios'

/** AI 会话信息 */
export interface Session {
  id: number // 编号
  agentId: number // Agent 编号
  agentName?: string // Agent 名称
  agentAvatar?: string // Agent 头像
  userId: number // 用户编号
  userNickname?: string // 用户昵称
  title: string // 标题
  pinned?: boolean // 是否置顶
  pinnedTime?: Date // 置顶时间
  modelId?: number // 会话选用的模型编号
  modelName?: string // 会话选用的模型名称
  webSearch?: boolean // 是否联网搜索
  reasoningLevel?: string // 思考档位，为空时使用模型默认档位
  messageCount?: number // 消息数，仅管理端分页返回
  sandboxConfigId?: number // 沙箱配置编号：首次在沙箱中执行时写入
  sandboxInstanceId?: number // 沙箱实例编号
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

// AI 会话 API
export const SessionApi = {
  // 创建【我的】会话：可一并保存新会话选择的模型、联网、思考档位
  createSessionMy: async (data: {
    agentId: number
    modelId?: number
    webSearch?: boolean
    reasoningLevel?: string
  }): Promise<number> => {
    return await request.post({ url: `/ai1/session/create-my`, data })
  },

  // 修改【我的】会话：字段为空时不修改；reasoningLevel 为空串时恢复模型默认档位
  updateSessionMy: async (data: {
    id: number
    title?: string
    pinned?: boolean
    webSearch?: boolean
    reasoningLevel?: string
  }) => {
    return await request.put({ url: `/ai1/session/update-my`, data })
  },

  // 切换【我的】会话模型，modelId 为空时恢复 Agent 默认模型；思考档位恢复为模型默认
  updateSessionModelMy: async (data: { id: number; modelId?: number }) => {
    return await request.put({ url: `/ai1/session/update-model-my`, data })
  },

  // 获得【我的】会话
  getSessionMy: async (id: number): Promise<Session> => {
    return await request.get({ url: `/ai1/session/get-my?id=` + id })
  },

  // 删除【我的】会话
  deleteSessionMy: async (id: number) => {
    return await request.delete({ url: `/ai1/session/delete-my?id=` + id })
  },

  // 获得【我的】会话列表
  getSessionMyList: async (agentId?: number): Promise<Session[]> => {
    return await request.get({ url: `/ai1/session/my-list`, params: { agentId } })
  },

  // 获得会话分页（管理端）
  getSessionPage: async (params: any) => {
    return await request.get({ url: `/ai1/session/page`, params })
  }
}
