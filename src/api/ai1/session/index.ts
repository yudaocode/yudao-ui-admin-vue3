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
  messageCount?: number // 消息数，仅管理端分页返回
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

// AI 会话 API
export const SessionApi = {
  // 创建【我的】会话
  createSessionMy: async (agentId: number): Promise<number> => {
    return await request.post({ url: `/ai1/session/create-my`, data: { agentId } })
  },

  // 修改【我的】会话（标题、模型）
  updateSessionMy: async (data: { id: number; title?: string; pinned?: boolean }) => {
    return await request.put({ url: `/ai1/session/update-my`, data })
  },

  // 切换【我的】会话模型，modelId 为空时恢复 Agent 默认模型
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
