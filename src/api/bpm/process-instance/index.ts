import request from '@/config/axios'
import type { BpmProcessDefinitionRespVO } from '@/api/bpm/definition'
import type { BpmTaskRespVO } from '@/api/bpm/task'
import type {
  CandidateStrategy,
  NodeType,
  SimpleFlowNode
} from '@/components/SimpleProcessDesignerV2/src/consts'

/** 用户精简信息 VO */
export interface UserSimpleBaseVO {
  id: number // 用户编号
  nickname: string // 用户昵称
  avatar: string // 用户头像
  deptId?: number // 部门编号
  deptName?: string // 部门名称
}

/** 部门精简信息 VO */
export interface DeptSimpleBaseVO {
  id: number // 部门编号
  name: string // 部门名称
}

/** 流程实例的任务 */
export interface BpmProcessInstanceTask {
  id: string // 任务编号
  name: string // 任务名称
  assignee?: number // 任务分配人编号
  assigneeUser?: UserSimpleBaseVO // 任务分配人
}

/** 流程实例分页查询 Request VO */
export interface BpmProcessInstancePageReqVO extends PageParam {
  name?: string // 流程名称
  processDefinitionKey?: string // 流程定义的标识
  status?: number // 流程实例的状态
  category?: string // 流程分类
  createTime?: string[] // 发起时间
  endTime?: string[] // 结束时间
  startUserId?: number // 发起用户编号
  formFieldsParams?: string // 动态表单字段查询 JSON Str
}

/** 流程实例 Response VO */
export interface BpmProcessInstanceRespVO {
  id: string // 流程实例编号
  name: string // 流程名称
  summary?: { key: string; value: string }[] // 流程摘要
  category: string // 流程分类
  categoryName?: string // 流程分类名称
  status: number // 流程实例的状态，参见 BpmProcessInstanceStatusEnum 枚举
  startTime?: string // 发起时间
  endTime: string // 结束时间
  durationInMillis?: number // 持续时间
  formVariables?: Record<string, any> // 提交的表单值
  businessKey: string // 业务的唯一标识
  startUser?: UserSimpleBaseVO // 发起流程的用户
  processDefinitionId: string // 流程定义的编号
  processDefinition?: BpmProcessDefinitionRespVO // 流程定义
  tasks: BpmProcessInstanceTask[] // 当前审批中的任务
  createTime: string // 创建时间
}

/** 流程实例创建 Request VO */
export interface BpmProcessInstanceCreateReqVO {
  processDefinitionId: string // 流程定义的编号
  variables?: Record<string, any> // 变量实例（动态表单）
  startUserSelectAssignees?: Record<string, number[]> // 发起人自选审批人
}

/** 流程实例取消 Request VO */
export interface BpmProcessInstanceCancelReqVO {
  id: string // 流程实例的编号
  reason: string // 取消原因
}

/** 审批详情 Request VO */
export interface BpmApprovalDetailReqVO {
  processDefinitionId?: string // 流程定义的编号
  processVariablesStr?: string // 流程变量 JSON 字符串
  processInstanceId?: string // 流程实例的编号
  activityId?: string // 流程活动编号
  taskId?: string // 流程任务编号
}

/** 审批节点的任务信息 */
export interface BpmApprovalDetailActivityNodeTask {
  id: string // 任务编号
  ownerUser: UserSimpleBaseVO // 任务所属人
  assigneeUser: UserSimpleBaseVO // 任务分配人
  revisionTargetNode?: string // 退回修改的目标节点
  revisionTargetNodeName?: string // 退回修改的目标节点名称
  revisionAssigneeUser?: UserSimpleBaseVO // 退回修改的修改人
  status: number // 任务状态，参见 BpmTaskStatusEnum 枚举
  reason: string // 审批意见
  attachments?: string[] // 审批附件
  signPicUrl: string // 签名照片
}

/** 审批节点信息 */
export interface BpmApprovalDetailActivityNode {
  id: string // 节点编号
  name: string // 节点名称
  nodeType: NodeType // 节点类型
  candidateStrategy?: CandidateStrategy // 候选人策略
  candidateUserIds?: number[] // 候选人编号数组
  status: number // 节点状态，参见 BpmTaskStatusEnum 枚举
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  processInstanceId?: string // 子流程的流程实例编号
  candidateUsers?: UserSimpleBaseVO[] // 候选人用户列表
  tasks: BpmApprovalDetailActivityNodeTask[] // 审批任务列表
}

/** 审批详情 Response VO */
export interface BpmApprovalDetailRespVO {
  status: number // 流程实例的状态
  activityNodes: BpmApprovalDetailActivityNode[] // 活动节点列表
  formFieldsPermission?: Record<string, string> // 表单字段权限
  todoTask?: BpmTaskRespVO // 待办任务
  revisionTaskId?: string // 退回修改的任务编号
  revisionId?: string // 退回修改的批次编号
  processDefinition?: BpmProcessDefinitionRespVO // 流程定义
  processInstance?: BpmProcessInstanceRespVO // 流程实例
}

/** 流程实例的 BPMN 视图 Response VO */
export interface BpmProcessInstanceBpmnModelViewRespVO {
  processInstance: BpmProcessInstanceRespVO // 流程实例
  tasks: BpmTaskRespVO[] // 任务列表
  bpmnXml: string // BPMN XML
  simpleModel?: SimpleFlowNode // SIMPLE 模型
  unfinishedTaskActivityIds: string[] // 进行中的活动节点编号集合
  finishedTaskActivityIds: string[] // 已经完成的活动节点编号集合
  finishedSequenceFlowActivityIds: string[] // 已经完成的连线节点编号集合
  rejectedTaskActivityIds: string[] // 已经拒绝的活动节点编号集合
}

/** 流程打印数据的任务 */
export interface BpmProcessPrintDataTask {
  id: string // 任务编号
  name: string // 任务名称
  signPicUrl?: string // 签名图片地址
  description: string // 任务描述
}

/** 流程打印数据 Response VO */
export interface BpmProcessPrintDataRespVO {
  processInstance: BpmProcessInstanceRespVO // 流程实例
  printTemplateEnable: boolean // 是否开启自定义打印模板
  printTemplateHtml?: string // 自定义打印模板 HTML
  tasks: BpmProcessPrintDataTask[] // 审批任务列表
}

/** 抄送分页查询 Request VO */
export interface BpmProcessInstanceCopyPageReqVO extends PageParam {
  processInstanceName?: string // 流程名称
  createTime?: string[] // 抄送时间
}

/** 抄送 Response VO */
export interface BpmProcessInstanceCopyRespVO {
  id: number // 抄送主键
  startUser?: UserSimpleBaseVO // 发起人
  processInstanceId: string // 流程实例编号
  processInstanceName: string // 流程实例名称
  processInstanceStartTime: string // 流程实例的发起时间
  activityId?: string // 发起抄送的节点编号
  activityName?: string // 发起抄送的节点名称
  taskId?: string // 发起抄送的任务编号
  reason?: string // 抄送意见
  createUser?: UserSimpleBaseVO // 抄送人
  createTime: string // 抄送时间
  summary?: { key: string; value: string }[] // 流程摘要
}

/** 查询我的流程实例分页 */
export const getProcessInstanceMyPage = async (params: BpmProcessInstancePageReqVO) => {
  return await request.get<PageResult<BpmProcessInstanceRespVO[]>>({
    url: '/bpm/process-instance/my-page',
    params
  })
}

/** 查询管理流程实例分页 */
export const getProcessInstanceManagerPage = async (params: BpmProcessInstancePageReqVO) => {
  return await request.get<PageResult<BpmProcessInstanceRespVO[]>>({
    url: '/bpm/process-instance/manager-page',
    params
  })
}

/** 发起流程实例 */
export const createProcessInstance = async (data: BpmProcessInstanceCreateReqVO) => {
  return await request.post<string>({ url: '/bpm/process-instance/create', data: data })
}

/** 发起人取消流程实例 */
export const cancelProcessInstanceByStartUser = async (id: string, reason: string) => {
  const data: BpmProcessInstanceCancelReqVO = {
    id: id,
    reason: reason
  }
  return await request.delete<boolean>({
    url: '/bpm/process-instance/cancel-by-start-user',
    data: data
  })
}

/** 管理员取消流程实例 */
export const cancelProcessInstanceByAdmin = async (id: string, reason: string) => {
  const data: BpmProcessInstanceCancelReqVO = {
    id: id,
    reason: reason
  }
  return await request.delete<boolean>({ url: '/bpm/process-instance/cancel-by-admin', data: data })
}

/** 查询流程实例 */
export const getProcessInstance = async (id: string) => {
  return await request.get<BpmProcessInstanceRespVO>({
    url: '/bpm/process-instance/get?id=' + id
  })
}

/** 查询抄送流程分页 */
export const getProcessInstanceCopyPage = async (params: BpmProcessInstanceCopyPageReqVO) => {
  return await request.get<PageResult<BpmProcessInstanceCopyRespVO[]>>({
    url: '/bpm/process-instance/copy/page',
    params
  })
}

/** 查询审批详情 */
export const getApprovalDetail = async (params: BpmApprovalDetailReqVO) => {
  return await request.get<BpmApprovalDetailRespVO>({
    url: '/bpm/process-instance/get-approval-detail',
    params
  })
}

/** 查询下一个执行的流程节点 */
export const getNextApprovalNodes = async (params: BpmApprovalDetailReqVO) => {
  return await request.get<BpmApprovalDetailActivityNode[]>({
    url: '/bpm/process-instance/get-next-approval-nodes',
    params
  })
}

/** 查询表单字段权限（后端暂无 get-form-fields-permission 接口，沿用现有写法） */
export const getFormFieldsPermission = async (params: any) => {
  return await request.get({ url: '/bpm/process-instance/get-form-fields-permission', params })
}

/** 查询流程实例的 BPMN 模型视图 */
export const getProcessInstanceBpmnModelView = async (id: string) => {
  return await request.get<BpmProcessInstanceBpmnModelViewRespVO>({
    url: '/bpm/process-instance/get-bpmn-model-view?id=' + id
  })
}

/** 查询流程实例的打印数据 */
export const getProcessInstancePrintData = async (id: string) => {
  return await request.get<BpmProcessPrintDataRespVO>({
    url: '/bpm/process-instance/get-print-data?processInstanceId=' + id
  })
}
