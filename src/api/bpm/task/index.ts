import request from '@/config/axios'
import type { UserSimpleBaseVO } from '@/api/bpm/process-instance'

/**
 * 任务状态枚举
 */
export enum TaskStatusEnum {
  /**
   * 跳过
   */
  SKIP = -2,
  /**
   * 未开始
   */
  NOT_START = -1,

  /**
   * 待审批
   */
  WAIT = 0,
  /**
   * 审批中
   */
  RUNNING = 1,
  /**
   * 审批通过
   */
  APPROVE = 2,

  /**
   * 审批不通过
   */
  REJECT = 3,

  /**
   * 已取消
   */
  CANCEL = 4,
  /**
   * 已退回
   */
  RETURN = 5,
  /**
   * 审批通过中
   */
  APPROVING = 7,
  /**
   * 已退回，等待修改：修改人重新提交后，由审批人继续审批
   */
  WAIT_REVISION = 8
}

/** 流程任务分页查询 Request VO */
export interface BpmTaskPageReqVO extends PageParam {
  name?: string // 流程任务名
  category?: string // 流程分类
  processDefinitionKey?: string // 流程定义的标识
  status?: number // 审批状态，仅【已办】使用
  createTime?: string[] // 创建时间
}

/** 流程任务关联的流程实例 */
export interface BpmTaskProcessInstance {
  id: string // 流程实例编号
  name: string // 流程实例名称
  createTime: string // 提交时间
  processDefinitionId: string // 流程定义的编号
  summary?: { key: string; value: string }[] // 流程摘要
  startUser?: UserSimpleBaseVO // 发起人的用户信息
}

/** 操作按钮设置 */
export interface BpmTaskOperationButtonSetting {
  displayName: string // 按钮名称
  enable: boolean // 是否启用
}

/** 流程任务 Response VO */
export interface BpmTaskRespVO {
  id: string // 任务编号
  name: string // 任务名字
  createTime: string // 创建时间
  endTime?: string // 结束时间
  durationInMillis?: number // 持续时间
  status: number // 任务状态，参见 BpmTaskStatusEnum 枚举
  reason?: string // 审批理由
  signPicUrl?: string // 签名照片
  attachments?: string[] // 审批附件
  owner?: number // 负责人的用户编号
  ownerUser?: UserSimpleBaseVO // 负责人的用户信息
  assignee?: number // 分配人的用户编号
  assigneeUser?: UserSimpleBaseVO // 分配人的用户信息
  taskDefinitionKey: string // 任务定义的标识
  processInstanceId: string // 所属流程实例编号
  processInstance?: BpmTaskProcessInstance // 所属流程实例
  parentTaskId?: string // 父任务编号
  children?: BpmTaskRespVO[] // 子任务，由加签生成
  formId?: number // 表单编号
  formName?: string // 表单名字
  formConf?: string // 表单的配置，JSON 字符串
  formFields?: string[] // 表单项的数组
  formVariables?: Record<string, any> // 提交的表单值
  buttonsSetting?: Record<number, BpmTaskOperationButtonSetting> // 操作按钮设置
  signEnable?: boolean // 是否需要签名
  reasonRequire?: boolean // 是否填写审批意见
  revisionId?: string // 退回修改的批次编号
  nodeType?: number // 节点类型，参见 BpmSimpleModelNodeTypeEnum 枚举
}

/** 通过流程任务 Request VO */
export interface BpmTaskApproveReqVO {
  id: string // 任务编号
  reason: string // 审批意见
  signPicUrl?: string // 签名
  attachments?: string[] // 审批附件
  variables?: Record<string, any> // 变量实例（动态表单）
  nextAssignees?: Record<string, number[]> // 下一个节点审批人
  revisionId?: string // 退回修改的批次编号
}

/** 不通过流程任务 Request VO */
export interface BpmTaskRejectReqVO {
  id: string // 任务编号
  reason: string // 审批意见
  attachments?: string[] // 审批附件
  revisionId?: string // 退回修改的批次编号
}

/** 退回流程任务 Request VO */
export interface BpmTaskReturnReqVO {
  id: string // 任务编号
  targetTaskDefinitionKey: string // 回退到的任务 Key
  reason: string // 回退意见
}

/** 委派流程任务 Request VO */
export interface BpmTaskDelegateReqVO {
  id: string // 任务编号
  delegateUserId: number // 被委派人编号
  reason: string // 委派原因
}

/** 转派流程任务 Request VO */
export interface BpmTaskTransferReqVO {
  id: string // 任务编号
  assigneeUserId: number // 新审批人的用户编号
  reason: string // 转派原因
}

/** 加签流程任务 Request VO */
export interface BpmTaskSignCreateReqVO {
  id: string // 需要加签的任务编号
  userIds: number[] // 加签的用户编号
  type: string // 加签类型，参见 BpmTaskSignTypeEnum 枚举
  reason: string // 加签原因
}

/** 减签流程任务 Request VO */
export interface BpmTaskSignDeleteReqVO {
  id: string // 被减签的任务编号
  reason: string // 减签原因
}

/** 抄送流程任务 Request VO */
export interface BpmTaskCopyReqVO {
  id: string // 任务编号
  copyUserIds: number[] // 抄送的用户编号
  reason: string // 抄送意见
}

/** 退回修改后重新提交 Request VO */
export interface BpmTaskResubmitReqVO {
  taskId: string // 任务编号
  revisionId: string // 退回修改的批次编号，来自审批详情
  variables: Record<string, any> // 修改的表单变量，只能包含退回目标节点可编辑的字段
}

/** 获得待办任务分页 */
export const getTaskTodoPage = async (params: BpmTaskPageReqVO) => {
  return await request.get<PageResult<BpmTaskRespVO[]>>({ url: '/bpm/task/todo-page', params })
}

/** 获得退回修改中的任务分页（待我修改） */
export const getTaskRevisionPage = async (params: BpmTaskPageReqVO) => {
  return await request.get<PageResult<BpmTaskRespVO[]>>({ url: '/bpm/task/revision-page', params })
}

/** 退回修改后，重新提交 */
export const resubmitTask = async (data: BpmTaskResubmitReqVO) => {
  return await request.put<boolean>({ url: '/bpm/task/resubmit', data })
}

/** 获得已办任务分页 */
export const getTaskDonePage = async (params: BpmTaskPageReqVO) => {
  return await request.get<PageResult<BpmTaskRespVO[]>>({ url: '/bpm/task/done-page', params })
}

/** 获得全部任务的分页 */
export const getTaskManagerPage = async (params: BpmTaskPageReqVO) => {
  return await request.get<PageResult<BpmTaskRespVO[]>>({ url: '/bpm/task/manager-page', params })
}

/** 通过任务 */
export const approveTask = async (data: BpmTaskApproveReqVO) => {
  return await request.put<boolean>({ url: '/bpm/task/approve', data })
}

/** 不通过任务 */
export const rejectTask = async (data: BpmTaskRejectReqVO) => {
  return await request.put<boolean>({ url: '/bpm/task/reject', data })
}

/** 获得指定流程实例的任务列表 */
export const getTaskListByProcessInstanceId = async (processInstanceId: string) => {
  return await request.get<BpmTaskRespVO[]>({
    url: '/bpm/task/list-by-process-instance-id?processInstanceId=' + processInstanceId
  })
}

/** 获得所有可退回的节点（后端只返回 name、taskDefinitionKey） */
export const getTaskListByReturn = async (id: string) => {
  return await request.get<Pick<BpmTaskRespVO, 'name' | 'taskDefinitionKey'>[]>({
    url: '/bpm/task/list-by-return',
    params: { id }
  })
}

/** 退回 */
export const returnTask = async (data: BpmTaskReturnReqVO) => {
  return await request.put<boolean>({ url: '/bpm/task/return', data })
}

/** 委派 */
export const delegateTask = async (data: BpmTaskDelegateReqVO) => {
  return await request.put<boolean>({ url: '/bpm/task/delegate', data })
}

/** 转派 */
export const transferTask = async (data: BpmTaskTransferReqVO) => {
  return await request.put<boolean>({ url: '/bpm/task/transfer', data })
}

/** 加签 */
export const createSignTask = async (data: BpmTaskSignCreateReqVO) => {
  return await request.put<boolean>({ url: '/bpm/task/create-sign', data })
}

/** 减签 */
export const deleteSignTask = async (data: BpmTaskSignDeleteReqVO) => {
  return await request.delete<boolean>({ url: '/bpm/task/delete-sign', data })
}

/** 抄送 */
export const copyTask = async (data: BpmTaskCopyReqVO) => {
  return await request.put<boolean>({ url: '/bpm/task/copy', data })
}

/** 撤回 */
export const withdrawTask = async (taskId: string) => {
  return await request.put<boolean>({ url: '/bpm/task/withdraw', params: { taskId } })
}

/** 获得我的待办任务（后端暂无 my-todo 接口，沿用现有写法） */
export const myTodoTask = async (processInstanceId: string) => {
  return await request.get({ url: '/bpm/task/my-todo?processInstanceId=' + processInstanceId })
}

/** 获得指定父任务的子任务列表（减签使用） */
export const getTaskListByParentTaskId = async (parentTaskId: string) => {
  return await request.get<BpmTaskRespVO[]>({
    url: '/bpm/task/list-by-parent-task-id?parentTaskId=' + parentTaskId
  })
}
