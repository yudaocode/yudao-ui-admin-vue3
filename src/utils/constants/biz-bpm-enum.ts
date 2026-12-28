/** 流程模型类型 */
export const BpmModelType = {
  BPMN: 10, // BPMN 设计器
  SIMPLE: 20 // 简易设计器
}

/** 流程模型表单类型 */
export const BpmModelFormType = {
  NORMAL: 10, // 流程表单
  CUSTOM: 20 // 业务表单
}

/** 流程实例状态 */
export const BpmProcessInstanceStatus = {
  NOT_START: -1, // 未开始
  RUNNING: 1, // 审批中
  APPROVE: 2, // 审批通过
  REJECT: 3, // 审批不通过
  CANCEL: 4 // 已取消
}

/** 任务状态枚举 */
export const BpmTaskStatusEnum = {
  SKIP: -2, // 跳过
  NOT_START: -1, // 未开始
  WAIT: 0, // 待审批
  RUNNING: 1, // 审批中
  APPROVE: 2, // 审批通过
  REJECT: 3, // 审批不通过
  CANCEL: 4, // 已取消
  RETURN: 5, // 已退回
  APPROVING: 7, // 审批通过中
  WAIT_REVISION: 8 // 已退回，等待修改：修改人重新提交后，由审批人继续审批
}

/** 自动审批类型 */
export const BpmAutoApproveType = {
  NONE: 0, // 不自动通过
  APPROVE_ALL: 1, // 仅审批一次，后续重复的审批节点均自动通过
  APPROVE_SEQUENT: 2 // 仅针对连续审批的节点自动通过
}

export const BPM_PROCESS_LISTENER_EXECUTION_EVENT_OPTIONS = [
  { label: '开始', value: 'start' },
  { label: '结束', value: 'end' }
] // 执行监听器事件选项

export const BPM_PROCESS_LISTENER_TASK_EVENT_OPTIONS = [
  { label: '创建', value: 'create' },
  { label: '指派', value: 'assignment' },
  { label: '完成', value: 'complete' },
  { label: '删除', value: 'delete' },
  { label: '更新', value: 'update' },
  { label: '超时', value: 'timeout' }
] // 任务监听器事件选项

/**
 * 用户任务的审批类型。 【参考飞书】
 */
export enum BpmUserTaskApproveTypeEnum {
  USER = 1, // 人工审批
  AUTO_APPROVE = 2, // 自动通过
  AUTO_REJECT = 3 // 自动拒绝
}

/**
 * 多人审批方式类型枚举 （ 用于审批节点 ）
 */
export enum BpmUserTaskApproveMethodEnum {
  RANDOM_SELECT_ONE_APPROVE = 1, // 随机挑选一人审批
  APPROVE_BY_RATIO = 2, // 多人会签(按通过比例)
  ANY_APPROVE = 3, // 多人或签(通过只需一人，拒绝只需一人)
  SEQUENTIAL_APPROVE = 4 // 多人依次审批
}

/**
 * 条件配置类型 （ 用于条件节点配置 ）
 */
export enum BpmSimpleModeConditionTypeEnum {
  EXPRESSION = 1, // 条件表达式
  RULE = 2 // 条件规则
}

/**
 * 审批拒绝类型枚举
 */
export enum BpmUserTaskRejectHandlerTypeEnum {
  FINISH_PROCESS = 1, // 结束流程
  RETURN_USER_TASK = 2 // 驳回到指定节点
}

/**
 * 退回后的审批方式
 */
export enum BpmReturnApproveModeEnum {
  RESTART = 1, // 重新依次审批：从退回的目标节点开始，重新依次审批（默认，与旧流程一致）
  RESUME_SOURCE = 2 // 从当前节点审批：退回的目标节点审批人修改表单并重新提交后，回到当前节点审批；仅当前节点只有一位审批人时生效，否则仍重新依次审批
}

/**
 * 用户任务超时处理类型枚举
 */
export enum BpmUserTaskTimeoutHandlerTypeEnum {
  REMINDER = 1, // 自动提醒
  APPROVE = 2, // 自动同意
  REJECT = 3, // 自动拒绝
  AUTO_JUMP = 4 // 自动跳转：跳转到指定的审批节点，仅仿钉钉设计器支持
}

/**
 * 用户任务的审批人为空时，处理类型枚举
 */
export enum BpmUserTaskAssignEmptyHandlerTypeEnum {
  APPROVE = 1, // 自动通过
  REJECT = 2, // 自动拒绝
  ASSIGN_USER, // 指定人员审批
  ASSIGN_ADMIN = 4 // 转交给流程管理员
}

/**
 * 用户任务的审批人与发起人相同时，处理类型枚举
 */
export enum BpmUserTaskAssignStartUserHandlerTypeEnum {
  START_USER_AUDIT = 1, // 由发起人对自己审批
  SKIP = 2, // 自动跳过【参考飞书】：1）如果当前节点还有其他审批人，则交由其他审批人进行审批；2）如果当前节点没有其他审批人，则该节点自动通过
  ASSIGN_DEPT_LEADER = 3 // 转交给部门负责人审批
}

/**
 * 延迟类型
 */
export enum BpmDelayTimerTypeEnum {
  FIXED_TIME_DURATION = 1, // 固定时长
  FIXED_DATE_TIME = 2 // 固定日期时间
}

/**
 * 触发器类型枚举
 */
export enum BpmTriggerTypeEnum {
  HTTP_REQUEST = 1, // 发送 HTTP 请求触发器
  HTTP_CALLBACK = 2, // 接收 HTTP 回调请求触发器
  FORM_UPDATE = 10, // 表单数据更新触发器
  FORM_DELETE = 11 // 表单数据删除触发器
}

/**
 * 子流程发起人类型
 */
export enum BpmChildProcessStartUserTypeEnum {
  MAIN_PROCESS_START_USER = 1, // 同主流程发起人
  FROM_FORM = 2 // 表单
}

/**
 * 子流程发起人为空时的处理类型
 */
export enum BpmChildProcessStartUserEmptyTypeEnum {
  MAIN_PROCESS_START_USER = 1, // 同主流程发起人
  CHILD_PROCESS_ADMIN = 2, // 子流程管理员
  MAIN_PROCESS_ADMIN = 3 // 主流程管理员
}

/**
 * 子流程多实例来源类型
 */
export enum BpmChildProcessMultiInstanceSourceTypeEnum {
  FIXED_QUANTITY = 1, // 固定数量
  NUMBER_FORM = 2, // 数字表单
  MULTIPLE_FORM = 3 // 多选表单
}

/**
 * HTTP 请求参数类型
 */
export enum BpmHttpRequestParamTypeEnum {
  FIXED_VALUE = 1, // 固定值
  FROM_FORM = 2 // 表单
}

/**
 * 节点类型
 */
export enum BpmNodeTypeEnum {
  END_EVENT_NODE = 1, // 结束节点
  START_USER_NODE = 10, // 发起人节点
  USER_TASK_NODE = 11, // 审批人节点
  COPY_TASK_NODE = 12, // 抄送人节点
  TRANSACTOR_NODE = 13, // 办理人节点
  DELAY_TIMER_NODE = 14, // 延迟器节点
  TRIGGER_NODE = 15, // 触发器节点
  CHILD_PROCESS_NODE = 20, // 子流程节点
  CONDITION_NODE = 50, // 条件节点
  CONDITION_BRANCH_NODE = 51, // 条件分支节点 (对应排他网关)
  PARALLEL_BRANCH_NODE = 52, // 并行分支节点 (对应并行网关)
  INCLUSIVE_BRANCH_NODE = 53, // 包容分支节点 (对应包容网关)
  ROUTER_BRANCH_NODE = 54 // 路由分支节点
}

/** 节点 Id 枚举 */
export enum BpmNodeIdEnum {
  START_USER_NODE_ID = 'StartUserNode', // 发起人节点 Id
  END_EVENT_NODE_ID = 'EndEvent' // 结束节点 Id
}

/**
 * 候选人策略枚举 （ 用于审批节点。抄送节点 )
 */
export enum BpmCandidateStrategyEnum {
  ROLE = 10, // 指定角色
  DEPT_MEMBER = 20, // 部门成员
  DEPT_LEADER = 21, // 部门的负责人
  MULTI_LEVEL_DEPT_LEADER = 23, // 连续多级部门的负责人
  POST = 22, // 指定岗位
  USER = 30, // 指定用户
  APPROVE_USER_SELECT = 34, // 审批人自选
  START_USER_SELECT = 35, // 发起人自选
  START_USER = 36, // 发起人自己
  START_USER_DEPT_LEADER = 37, // 发起人部门负责人
  START_USER_MULTI_LEVEL_DEPT_LEADER = 38, // 发起人连续多级部门的负责人
  USER_GROUP = 40, // 指定用户组
  FORM_USER = 50, // 表单内用户字段
  FORM_DEPT_LEADER = 51, // 表单内部门负责人
  EXPRESSION = 60 // 流程表达式
}

/**
 * 表单权限的枚举
 */
export enum BpmFieldPermissionType {
  READ = '1', // 只读
  WRITE = '2', // 编辑
  NONE = '3' // 隐藏
}

/**
 * 操作按钮类型枚举 (用于审批节点)
 */
export enum BpmTaskOperationButtonTypeEnum {
  APPROVE = 1, // 通过
  REJECT = 2, // 拒绝
  TRANSFER = 3, // 转办
  DELEGATE = 4, // 委派
  ADD_SIGN = 5, // 加签
  RETURN = 6, // 退回
  COPY = 7 // 抄送
}

/**
 * 流程实例的变量枚举
 */
export enum ProcessVariableEnum {
  START_USER_ID = 'PROCESS_START_USER_ID', // 发起用户 ID
  START_TIME = 'PROCESS_START_TIME', // 发起时间
  PROCESS_DEFINITION_NAME = 'PROCESS_DEFINITION_NAME' // 流程定义名称
}
