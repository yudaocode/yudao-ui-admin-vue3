import request from '@/config/axios'

/** AI 工作流分页 Request VO */
export interface AiWorkflowPageReqVO extends PageParam {
  name?: string // 名称
  code?: string // 标识
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** AI 工作流新增/修改 Request VO */
export interface AiWorkflowSaveReqVO {
  id?: number // 编号
  code: string // 工作流标识
  name: string // 工作流名称
  remark?: string // 备注
  graph: string // 工作流模型
  status: number // 状态
}

/** AI 工作流 Response VO */
export interface AiWorkflowRespVO {
  id: number // 编号
  code: string // 工作流标识
  name: string // 工作流名称
  remark: string // 备注
  status: number // 状态
  graph: string // 工作流模型 JSON
  createTime: Date // 创建时间
}

/** AI 工作流图校验 Request VO */
export interface AiWorkflowValidateReqVO {
  graph: string // 工作流模型（Vue Flow 图的 JSON 字符串，可未保存）
}

/** AI 工作流图校验错误 */
export interface AiWorkflowGraphError {
  nodeId?: string // 出错的节点编号；与整图相关时为空
  edgeId?: string // 出错的边编号；不是边的错误时为空
  field?: string // 出错的字段：节点的 id、type、data.config 内的配置路径，或边的 source、target
  message: string // 错误信息
}

/** AI 工作流图校验 Response VO */
export interface AiWorkflowValidateRespVO {
  valid: boolean // 是否通过
  errors: AiWorkflowGraphError[] // 错误列表，通过时为空数组
}

/** 获得 AI 工作流分页 */
export const getWorkflowPage = async (params: AiWorkflowPageReqVO) => {
  return await request.get<PageResult<AiWorkflowRespVO[]>>({ url: '/ai1/workflow/page', params })
}

/** 获得 AI 工作流 */
export const getWorkflow = async (id: number) => {
  return await request.get<AiWorkflowRespVO>({ url: '/ai1/workflow/get?id=' + id })
}

/** 创建 AI 工作流 */
export const createWorkflow = async (data: AiWorkflowSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/workflow/create', data })
}

/** 更新 AI 工作流 */
export const updateWorkflow = async (data: AiWorkflowSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/workflow/update', data })
}

/** 删除 AI 工作流 */
export const deleteWorkflow = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/workflow/delete?id=' + id })
}

/** 校验 AI 工作流图（可未保存） */
export const validateWorkflow = async (data: AiWorkflowValidateReqVO) => {
  return await request.post<AiWorkflowValidateRespVO>({ url: '/ai1/workflow/validate', data })
}
