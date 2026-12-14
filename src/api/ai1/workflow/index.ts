import request from '@/config/axios'

// AI 工作流
export interface WorkflowVO {
  id: number // 编号
  code: string // 工作流标识
  name: string // 工作流名称
  remark?: string // 备注
  status: number // 状态，见 CommonStatusEnum
  graph?: string // 图 JSON：所有者、管理员读到草稿，其他用户读到线上版本；分页不返回
  version?: number | null // 线上版本号；为空表示还没有发布
  userId?: number // 所属用户编号
  userNickname?: string // 所属用户昵称
  publicStatus: boolean // 是否公开到工作流广场
  nodeCount?: number // 节点数量
  edgeCount?: number // 连线数量
  draftChanged?: boolean // 草稿是否有未发布的修改；只在获得单个工作流、并且是所有者或管理员时返回
  createTime?: number // 创建时间
  updateTime?: number // 更新时间
}

// AI 工作流版本
// TODO @AI：简化下，继续复用 WorkflowVO；
export interface WorkflowVersionVO {
  id: number // 编号
  workflowId: number // 工作流编号
  version: number // 版本号
  graph?: string // 图 JSON：发布时的快照；列表不返回
  remark?: string // 发布说明
  creator?: string // 发布人编号
  creatorNickname?: string // 发布人昵称
  createTime: number // 发布时间
}

// 获得【我的】工作流分页
export const getWorkflowMyPage = async (params) => {
  return await request.get({ url: '/ai1/workflow/my-page', params })
}

// 获得工作流广场分页：已公开、启用并且已发布
export const getWorkflowMarketPage = async (params) => {
  return await request.get({ url: '/ai1/workflow/market-page', params })
}

// 获得工作流分页（控制台）
export const getWorkflowPage = async (params) => {
  return await request.get({ url: '/ai1/workflow/page', params })
}

// 获得可用工作流精简列表：启用、已发布，且已公开或属于自己
export const getWorkflowSimpleList = async (): Promise<WorkflowVO[]> => {
  return await request.get({ url: '/ai1/workflow/simple-list' })
}

export const getWorkflow = async (id) => {
  return await request.get({ url: '/ai1/workflow/get?id=' + id })
}

// 获得线上版本的图（JSON 字符串）；还没有发布时为空
export const getWorkflowVersionGraph = async (id: number): Promise<string | null> => {
  return await request.get({ url: '/ai1/workflow/get-version-graph?id=' + id })
}

export const createWorkflow = async (data) => {
  return await request.post({ url: '/ai1/workflow/create', data })
}

export const updateWorkflow = async (data) => {
  return await request.put({ url: '/ai1/workflow/update', data })
}

export const deleteWorkflow = async (id) => {
  return await request.delete({ url: '/ai1/workflow/delete?id=' + id })
}

// 复制工作流：自己的复制草稿，他人已公开的复制线上版本；返回新工作流的编号
export const copyWorkflow = async (id: number): Promise<number> => {
  return await request.post({ url: '/ai1/workflow/copy?id=' + id })
}

// 发布工作流：完整校验草稿后保存为新版本；返回新的版本号
export const publishWorkflow = async (data: { id: number; remark: string }): Promise<number> => {
  return await request.post({ url: '/ai1/workflow/publish', data })
}

// 公开到广场、取消公开；管理员可以强制下架
export const updateWorkflowPublicStatus = async (id: number, publicStatus: boolean) => {
  return await request.put({
    url: '/ai1/workflow/update-public-status',
    params: { id, publicStatus }
  })
}

// 校验工作流图（可未保存），返回 { valid, errors }
export const validateWorkflow = async (data: { graph: string }) => {
  return await request.post({ url: '/ai1/workflow/validate', data })
}

// 获得工作流的版本列表：按版本号倒序，不含图
// TODO @AI：是不是简单点，都包含图，不拆分的接口太细了；
export const getWorkflowVersionList = async (workflowId: number): Promise<WorkflowVersionVO[]> => {
  return await request.get({ url: '/ai1/workflow/version/list?workflowId=' + workflowId })
}

// 获得工作流版本：含发布时的图快照
// TODO @AI：是不是简单点，都包含图，不拆分的接口太细了；
export const getWorkflowVersion = async (id: number): Promise<WorkflowVersionVO> => {
  return await request.get({ url: '/ai1/workflow/version/get?id=' + id })
}

// 把版本恢复为草稿：线上版本不变
export const restoreWorkflowVersion = async (id: number) => {
  return await request.put({ url: '/ai1/workflow/version/restore?id=' + id })
}
