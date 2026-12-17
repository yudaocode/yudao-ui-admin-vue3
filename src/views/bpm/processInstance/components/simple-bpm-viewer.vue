<script lang="ts" setup>
import type { SimpleFlowNode } from '@/views/bpm/components/simple-process-design/consts'

import { SimpleProcessViewer } from '@/views/bpm/components/simple-process-design'
import { BpmTaskStatusEnum, BpmNodeTypeEnum } from '@/utils/constants'

defineOptions({ name: 'BpmProcessInstanceSimpleViewer' })

const props = withDefaults(
  defineProps<{
    loading?: boolean // 是否加载中
    modelView?: Record<string, any>
    simpleJson?: string // Simple 模型结构数据 (json 格式)
  }>(),
  {
    loading: false
  }
)
const simpleModel = ref<any>({})
const tasks = ref([])
const processInstance = ref()

/** 按流程实例的进度，设置 Simple 模型各节点的状态 */
function setSimpleModelNodeTaskStatus(
  simpleModel: SimpleFlowNode | undefined,
  processStatus: number,
  rejectedTaskActivityIds: string[],
  unfinishedTaskActivityIds: string[],
  finishedActivityIds: string[],
  finishedSequenceFlowActivityIds: string[],
  cancelledTaskActivityIds: string[]
) {
  if (!simpleModel) {
    return
  }
  // 结束节点
  if (simpleModel.type === BpmNodeTypeEnum.END_EVENT_NODE) {
    if (finishedActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = processStatus
    } else {
      simpleModel.activityStatus = BpmTaskStatusEnum.NOT_START
    }
    return
  }
  // 审批节点
  if (
    simpleModel.type === BpmNodeTypeEnum.START_USER_NODE ||
    simpleModel.type === BpmNodeTypeEnum.USER_TASK_NODE ||
    simpleModel.type === BpmNodeTypeEnum.TRANSACTOR_NODE ||
    simpleModel.type === BpmNodeTypeEnum.CHILD_PROCESS_NODE
  ) {
    simpleModel.activityStatus = BpmTaskStatusEnum.NOT_START
    if (rejectedTaskActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = BpmTaskStatusEnum.REJECT
    } else if (unfinishedTaskActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = BpmTaskStatusEnum.RUNNING
    } else if (cancelledTaskActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = BpmTaskStatusEnum.CANCEL
    } else if (finishedActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = BpmTaskStatusEnum.APPROVE
    }
  }
  // 抄送节点
  if (simpleModel.type === BpmNodeTypeEnum.COPY_TASK_NODE) {
    // 抄送节点,只有通过和未执行状态
    if (finishedActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = BpmTaskStatusEnum.APPROVE
    } else {
      simpleModel.activityStatus = BpmTaskStatusEnum.NOT_START
    }
  }
  // 延迟器节点
  if (simpleModel.type === BpmNodeTypeEnum.DELAY_TIMER_NODE) {
    // 延迟器节点,只有通过和未执行状态
    if (finishedActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = BpmTaskStatusEnum.APPROVE
    } else {
      simpleModel.activityStatus = BpmTaskStatusEnum.NOT_START
    }
  }
  // 触发器节点
  if (simpleModel.type === BpmNodeTypeEnum.TRIGGER_NODE) {
    // 触发器节点,只有通过和未执行状态
    if (finishedActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = BpmTaskStatusEnum.APPROVE
    } else {
      simpleModel.activityStatus = BpmTaskStatusEnum.NOT_START
    }
  }

  // 条件节点对应 SequenceFlow
  if (simpleModel.type === BpmNodeTypeEnum.CONDITION_NODE) {
    // 条件节点,只有通过和未执行状态
    if (finishedSequenceFlowActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = BpmTaskStatusEnum.APPROVE
    } else {
      simpleModel.activityStatus = BpmTaskStatusEnum.NOT_START
    }
  }
  // 网关节点
  if (
    simpleModel.type === BpmNodeTypeEnum.CONDITION_BRANCH_NODE ||
    simpleModel.type === BpmNodeTypeEnum.PARALLEL_BRANCH_NODE ||
    simpleModel.type === BpmNodeTypeEnum.INCLUSIVE_BRANCH_NODE ||
    simpleModel.type === BpmNodeTypeEnum.ROUTER_BRANCH_NODE
  ) {
    // 网关节点。只有通过和未执行状态
    if (finishedActivityIds.includes(simpleModel.id)) {
      simpleModel.activityStatus = BpmTaskStatusEnum.APPROVE
    } else {
      simpleModel.activityStatus = BpmTaskStatusEnum.NOT_START
    }
    simpleModel.conditionNodes?.forEach((node) => {
      setSimpleModelNodeTaskStatus(
        node,
        processStatus,
        rejectedTaskActivityIds,
        unfinishedTaskActivityIds,
        finishedActivityIds,
        finishedSequenceFlowActivityIds,
        cancelledTaskActivityIds
      )
    })
  }

  setSimpleModelNodeTaskStatus(
    simpleModel.childNode,
    processStatus,
    rejectedTaskActivityIds,
    unfinishedTaskActivityIds,
    finishedActivityIds,
    finishedSequenceFlowActivityIds,
    cancelledTaskActivityIds
  )
}

/**
 * 获得已取消的活动节点编号集合，只包括 UserTask
 *
 * 判断规则：节点最近一次创建任务之后，没有任务被处理（即没有取消之外的结束状态）。
 * 例如说：流程被取消、审批不通过时，其它进行中的节点
 * 补充说明：1）或签等情况，一人通过、其它人被取消，通过的时间不早于任务的创建时间，所以仍为通过；
 *         2）被撤回、退回后又重新执行的节点，以最近一次创建的任务为准
 */
function getCancelledTaskActivityIds(tasks: any[], finishedActivityIds: string[]): string[] {
  const getTime = (time: any) => new Date(time).getTime()
  return finishedActivityIds.filter((activityId) => {
    const activityTasks = (tasks || []).filter((task) => task.taskDefinitionKey === activityId)
    if (activityTasks.length === 0) {
      return false
    }
    const lastCreateTime = Math.max(...activityTasks.map((task) => getTime(task.createTime)))
    const handledEndTimes = activityTasks
      .filter((task) => task.status !== BpmTaskStatusEnum.CANCEL && task.endTime)
      .map((task) => getTime(task.endTime))
    return handledEndTimes.length === 0 || Math.max(...handledEndTimes) < lastCreateTime
  })
}

/** 监控模型视图 包括任务列表、进行中的活动节点编号等 */
watch(
  () => props.modelView,
  async (newModelView) => {
    if (newModelView) {
      tasks.value = newModelView.tasks
      processInstance.value = newModelView.processInstance
      const rejectedTaskActivityIds: string[] = newModelView.rejectedTaskActivityIds // 已经拒绝的活动节点编号集合，只包括 UserTask
      const unfinishedTaskActivityIds: string[] = newModelView.unfinishedTaskActivityIds // 进行中的活动节点编号集合， 只包括 UserTask
      const finishedActivityIds: string[] = newModelView.finishedTaskActivityIds // 已经完成的活动节点编号集合， 包括 UserTask、Gateway 等
      const finishedSequenceFlowActivityIds: string[] = newModelView.finishedSequenceFlowActivityIds // 已经完成的连线节点编号集合，只包括 SequenceFlow
      const cancelledTaskActivityIds = getCancelledTaskActivityIds(
        newModelView.tasks,
        finishedActivityIds
      ) // 已经取消的活动节点编号集合，只包括 UserTask
      setSimpleModelNodeTaskStatus(
        newModelView.simpleModel,
        newModelView.processInstance?.status,
        rejectedTaskActivityIds,
        unfinishedTaskActivityIds,
        finishedActivityIds,
        finishedSequenceFlowActivityIds,
        cancelledTaskActivityIds
      )
      simpleModel.value = newModelView.simpleModel ? newModelView.simpleModel : {}
    }
  },
  // 不加 immediate 会错过唯一一次赋值，导致流程图空白
  { immediate: true }
)

/** 监控模型结构数据 */
watch(
  () => props.simpleJson,
  async (value) => {
    if (value) {
      simpleModel.value = JSON.parse(value)
    }
  },
  // immediate：同上，组件挂载时 simpleJson 可能已经传入
  { immediate: true }
)
</script>

<template>
  <div v-loading="loading" class="process-viewer-container">
    <SimpleProcessViewer
      :flow-node="simpleModel"
      :tasks="tasks"
      :process-instance="processInstance"
    />
  </div>
</template>

<style lang="scss" scoped></style>
