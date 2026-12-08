import request from '@/config/axios'

/** AI 会话分页 Request VO */
export interface AiSessionPageReqVO extends PageParam {
  agentId?: number // Agent 编号
  title?: string // 标题，模糊匹配
  userId?: number // 用户编号
  createTime?: string[] // 创建时间
  sandboxConfigId?: number // 沙箱配置编号
  sandboxInstanceId?: number // 沙箱实例编号；有值时也包含子 Agent 会话
}

/** AI 我的会话创建 Request VO */
export interface AiSessionCreateMyReqVO {
  agentId: number // Agent 编号
  modelId?: number // 会话模型编号；为空时使用 Agent 的默认模型
  webSearch?: boolean // 是否联网搜索，默认关闭
  reasoningLevel?: string // 思考档位；为空时使用模型默认档位
}

/** AI 我的会话修改 Request VO：字段为空时不修改 */
export interface AiSessionUpdateMyReqVO {
  id: number // 编号
  title?: string // 标题
  pinned?: boolean // 是否置顶
  webSearch?: boolean // 是否联网搜索
  reasoningLevel?: string // 思考档位：为空时不修改；空串表示使用模型默认档位
}

/** AI 我的会话切换模型 Request VO */
export interface AiSessionUpdateModelReqVO {
  id: number // 编号
  modelId?: number // 会话模型编号；为空表示恢复使用 Agent 的默认模型
}

/** AI 会话 Response VO */
export interface AiSessionRespVO {
  id: number // 编号
  agentId: number // Agent 编号
  agentName?: string // Agent 名称
  agentAvatar?: string // Agent 头像
  userId: number // 用户编号
  userNickname?: string // 用户昵称
  title: string // 标题
  pinned?: boolean // 是否置顶
  pinnedTime?: Date // 置顶时间
  modelId?: number // 会话模型编号；为空时使用 Agent 的默认模型
  modelName?: string // 实际使用的模型名称
  webSearch?: boolean // 是否联网搜索
  reasoningLevel?: string // 思考档位；为空时使用模型默认档位
  messageCount?: number // 消息数，仅管理端分页返回
  sandboxConfigId?: number // 沙箱配置编号；尚未初始化沙箱时为空
  sandboxInstanceId?: number // 沙箱实例编号；尚未初始化沙箱时为空
  createTime: Date // 创建时间
  updateTime: Date // 更新时间，即最近活跃时间
}

/** 创建【我的】会话：可一并保存选择的模型、联网搜索、思考档位 */
export const createSessionMy = async (data: AiSessionCreateMyReqVO) => {
  return await request.post<number>({ url: '/ai1/session/create-my', data })
}

/** 修改【我的】会话：字段为空时不修改；reasoningLevel 为空串时恢复模型默认档位 */
export const updateSessionMy = async (data: AiSessionUpdateMyReqVO) => {
  return await request.put<boolean>({ url: '/ai1/session/update-my', data })
}

/** 切换【我的】会话模型：modelId 为空时恢复 Agent 默认模型；思考档位恢复为模型默认 */
export const updateSessionModelMy = async (data: AiSessionUpdateModelReqVO) => {
  return await request.put<boolean>({ url: '/ai1/session/update-model-my', data })
}

/** 获得【我的】会话 */
export const getSessionMy = async (id: number) => {
  return await request.get<AiSessionRespVO>({ url: '/ai1/session/get-my?id=' + id })
}

/** 删除【我的】会话 */
export const deleteSessionMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/session/delete-my?id=' + id })
}

/** 获得【我的】会话列表 */
export const getSessionMyList = async (agentId?: number) => {
  return await request.get<AiSessionRespVO[]>({ url: '/ai1/session/my-list', params: { agentId } })
}

/** 获得会话分页（管理端） */
export const getSessionPage = async (params: AiSessionPageReqVO) => {
  return await request.get<PageResult<AiSessionRespVO[]>>({ url: '/ai1/session/page', params })
}
