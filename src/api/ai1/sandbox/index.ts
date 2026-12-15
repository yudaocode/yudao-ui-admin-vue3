import request from '@/config/axios'

/** AI 沙箱后端参数 */
export interface SandboxBackendConfig {
  image?: string // 容器镜像，Docker 必填
  cpus?: number // CPU 上限，为空时默认 1
  memoryMb?: number // 内存上限，单位：MB；为空时默认 1024
  pidsLimit?: number // 进程数上限，为空时默认 256
  networkEnabled?: boolean // 是否允许外网，默认禁止
  host?: string // 远程主机，远程 Runner 必填
  port?: number // SSH 端口，默认 22
  username?: string // SSH 用户名，远程 Runner 必填
  authType?: string // 认证方式，参见 AiSandboxSshAuthTypeEnum
  password?: string // SSH 口令，认证方式为口令时必填；只在详情中返回给有修改权限的用户
  privateKey?: string // SSH 私钥，认证方式为私钥时必填；只在详情中返回给有修改权限的用户
  hostKeyFingerprint?: string // 主机公钥指纹，远程 Runner 必填，格式：SHA256:...
}

/** AI 沙箱配置信息 */
export interface SandboxConfig {
  id?: number // 编号
  name: string // 配置名称
  backendType: number // 执行后端，参见 AiSandboxBackendTypeEnum
  backendConfig?: SandboxBackendConfig // 后端参数：Docker 的镜像与资源限制，远程 Runner 的 SSH 连接
  workspaceRoot?: string // 工作目录根
  idleTimeoutSeconds?: number // 闲置回收时间，单位：秒
  reuseEnabled?: boolean // 是否复用容器：同一用户、同一 Agent 的会话共用实例，各用会话子目录
  userIds?: number[] // 允许使用的用户编号；为空表示不授权任何用户
  status: number // 状态
  shellEnabled?: boolean // 是否提供命令执行工具（Bash、BashOutput、KillShell）
  readEnabled?: boolean // 是否提供文件读取工具（Read）
  writeEnabled?: boolean // 是否提供文件写入工具（Write、Edit）
  allowedShellCommands?: string[] // 允许执行的命令名；为空表示不限制
  agentNames?: string[] // 绑定的 Agent 名称
  activeInstanceCount?: number // 未回收的容器数量
  createTime?: Date // 创建时间
}

/** AI 沙箱配置测试结果 */
export interface SandboxConfigTest {
  success: boolean // 是否通过
  message: string // 测试过程描述
  dockerVersion?: string // Docker 版本
  elapsedMs: number // 测试耗时，单位：毫秒
}

// AI 沙箱 API
export const SandboxApi = {
  // 查询沙箱配置分页（控制台）
  getSandboxConfigPage: async (params: any) => {
    return await request.get({ url: `/ai1/sandbox/page`, params })
  },

  // 查询沙箱配置详情（控制台）
  getSandboxConfig: async (id: number): Promise<SandboxConfig> => {
    return await request.get({ url: `/ai1/sandbox/get?id=` + id })
  },

  // 查询沙箱配置精简列表（控制台筛选使用，含已停用）
  getSandboxConfigSimpleList: async (): Promise<SandboxConfig[]> => {
    return await request.get({ url: `/ai1/sandbox/simple-list` })
  },

  // 查询当前用户可用的沙箱配置精简列表（Agent 表单使用）
  getUsableSandboxConfigSimpleList: async (): Promise<SandboxConfig[]> => {
    return await request.get({ url: `/ai1/sandbox/usable-simple-list` })
  },

  // 新增沙箱配置
  createSandboxConfig: async (data: SandboxConfig) => {
    return await request.post({ url: `/ai1/sandbox/create`, data })
  },

  // 修改沙箱配置
  updateSandboxConfig: async (data: SandboxConfig) => {
    return await request.put({ url: `/ai1/sandbox/update`, data })
  },

  // 开启、停用沙箱配置
  updateSandboxConfigStatus: async (id: number, status: number) => {
    return await request.put({ url: `/ai1/sandbox/update-status`, params: { id, status } })
  },

  // 删除沙箱配置
  deleteSandboxConfig: async (id: number) => {
    return await request.delete({ url: `/ai1/sandbox/delete?id=` + id })
  },

  // 按表单测试沙箱配置：不保存配置
  testSandboxConfig: async (data: SandboxConfig): Promise<SandboxConfigTest> => {
    return await request.post({ url: `/ai1/sandbox/test`, data })
  },

  // 取消进行中的沙箱配置测试
  cancelTestSandboxConfig: () => {
    request.cancelRequest(`/ai1/sandbox/test`)
  }
}
