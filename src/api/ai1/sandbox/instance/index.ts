import request from '@/config/axios'

/** AI 沙箱实例关联的会话 */
export interface SandboxInstanceSession {
  id: number // 会话编号
  title?: string // 会话标题
}

/** AI 沙箱实例（容器）信息 */
export interface SandboxInstance {
  id: number // 编号
  sandboxConfigId: number // 沙箱配置编号
  containerId?: string // 容器编号，已回收时为空
  workspacePath?: string // 宿主目录（挂载为 /workspace），会话删除并清理后为空
  shared: boolean // 是否共享实例：同一用户、同一 Agent 的会话复用
  status: number // 状态，参见 AiSandboxInstanceStatusEnum
  lastActiveTime: Date // 最后活跃时间
  createTime: Date // 创建时间
  sessions?: SandboxInstanceSession[] // 关联的未删除会话
  userId?: number // 用户编号
  userNickname?: string // 用户昵称
  agentId?: number // Agent 编号
  agentName?: string // Agent 名称
}

// AI 沙箱实例 API
export const SandboxInstanceApi = {
  // 查询沙箱实例（容器）分页：已回收的实例仍可查
  getSandboxInstancePage: async (params: any) => {
    return await request.get({ url: `/ai1/sandbox/instance/page`, params })
  }
}
