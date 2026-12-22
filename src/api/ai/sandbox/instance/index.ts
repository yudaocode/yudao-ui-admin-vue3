import request from '@/config/axios'

/** AI 沙箱实例分页 Request VO */
export interface AiSandboxInstancePageReqVO extends PageParam {
  sandboxConfigId?: number // 沙箱配置编号，为空时查询全部配置
  status?: number // 状态，参见 AiSandboxInstanceStatusEnum 枚举
}

/** AI 沙箱实例关联的会话 */
export interface AiSandboxInstanceSession {
  id: number // 会话编号
  title?: string // 会话标题
}

/** AI 沙箱实例 Response VO */
export interface AiSandboxInstanceRespVO {
  id: number // 编号
  sandboxConfigId: number // 沙箱配置编号
  containerId?: string // 容器编号，已回收时为空
  workspacePath?: string // 宿主目录（挂载为 /workspace），会话删除并清理后为空
  shared: boolean // 是否共享实例：同一用户、同一 Agent 的会话复用
  status: number // 状态，参见 AiSandboxInstanceStatusEnum 枚举
  lastActiveTime: Date // 最后活跃时间
  createTime: Date // 创建时间
  sessions?: AiSandboxInstanceSession[] // 关联的未删除会话
  userId?: number // 用户编号
  userNickname?: string // 用户昵称
  agentId?: number // Agent 编号
  agentName?: string // Agent 名称
}

/** 查询沙箱实例分页：已回收的实例仍可查 */
export const getSandboxInstancePage = async (params: AiSandboxInstancePageReqVO) => {
  return await request.get<PageResult<AiSandboxInstanceRespVO>>({
    url: '/ai/sandbox/instance/page',
    params
  })
}
