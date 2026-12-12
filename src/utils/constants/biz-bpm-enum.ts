export const BpmModelType = {
  BPMN: 10, // BPMN 设计器
  SIMPLE: 20 // 简易设计器
}

export const BpmModelFormType = {
  NORMAL: 10, // 流程表单
  CUSTOM: 20 // 业务表单
}

export const BpmProcessInstanceStatus = {
  NOT_START: -1, // 未开始
  RUNNING: 1, // 审批中
  APPROVE: 2, // 审批通过
  REJECT: 3, // 审批不通过
  CANCEL: 4 // 已取消
}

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

export const BpmAutoApproveType = {
  NONE: 0, // 不自动通过
  APPROVE_ALL: 1, // 仅审批一次，后续重复的审批节点均自动通过
  APPROVE_SEQUENT: 2 // 仅针对连续审批的节点自动通过
}

/** 执行监听器事件选项 */
export const BPM_PROCESS_LISTENER_EXECUTION_EVENT_OPTIONS = [
  { label: '开始', value: 'start' },
  { label: '结束', value: 'end' }
]

/** 任务监听器事件选项 */
export const BPM_PROCESS_LISTENER_TASK_EVENT_OPTIONS = [
  { label: '创建', value: 'create' },
  { label: '指派', value: 'assignment' },
  { label: '完成', value: 'complete' },
  { label: '删除', value: 'delete' },
  { label: '更新', value: 'update' },
  { label: '超时', value: 'timeout' }
]
