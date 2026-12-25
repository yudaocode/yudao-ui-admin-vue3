<!-- 生产排产甘特图编辑页 -->
<script lang="ts" setup>
import { getGanttTaskList, getTask, updateTask } from '@/api/mes/pro/task'
import { getWorkOrder } from '@/api/mes/pro/work-order'
import {
  MesProTaskStatusEnum,
  MesProWorkOrderStatusEnum,
  MesProWorkOrderTypeEnum
} from '@/utils/constants'

import { GanttChart } from '../components'

defineOptions({ name: 'MesProTaskGanttEdit' })

const message = useMessage()
const formLoading = ref(false)
const taskList = ref<any[]>([]) // 甘特图任务数据

const pendingChanges = ref(new Map<number, any>()) // 待保存的修改 Map<taskId, changeData>
const pendingCount = computed(() => pendingChanges.value.size)
const ganttHeight = computed(() => window.innerHeight - 180)

/** 加载甘特图数据：只编辑已确认的自制工单 */
async function loadGanttData() {
  taskList.value = await getGanttTaskList({
    status: MesProWorkOrderStatusEnum.CONFIRMED,
    type: MesProWorkOrderTypeEnum.SELF
  })
}

/** 任务编辑回调 */
function handleTaskUpdate(change: any) {
  pendingChanges.value.set(change.id, change)
}

/** 批量保存 */
async function handleSave() {
  if (pendingChanges.value.size === 0) {
    return
  }
  formLoading.value = true
  try {
    const changes = Array.from(pendingChanges.value.values())

    // 保存前重新拉取任务和所属工单，避免编辑期间任务已结束或工单不再可排产
    const checkedChanges = await Promise.all(
      changes.map(async (change) => {
        const task = await getTask(change.id)
        const workOrder = task?.workOrderId ? await getWorkOrder(task.workOrderId) : undefined
        return {
          change,
          task,
          workOrder
        }
      })
    )
    const updates = checkedChanges.filter(
      ({ task, workOrder }) =>
        task?.id &&
        task.status !== MesProTaskStatusEnum.FINISHED &&
        task.status !== MesProTaskStatusEnum.CANCELED &&
        workOrder?.status === MesProWorkOrderStatusEnum.CONFIRMED &&
        workOrder.type === MesProWorkOrderTypeEnum.SELF
    )
    if (updates.length === 0) {
      message.warning('任务已结束或所属工单不可排产，不能调整')
      pendingChanges.value = new Map()
      await loadGanttData()
      return
    }

    // 只提交仍可排产的任务
    await Promise.all(
      updates.map(({ change }) =>
        updateTask({
          id: change.id,
          startTime: change.startTime,
          endTime: change.endTime,
          duration: change.duration
        } as any)
      )
    )
    const skippedCount = changes.length - updates.length
    message.success(
      skippedCount
        ? `已保存 ${updates.length} 条，跳过 ${skippedCount} 条不可排产任务`
        : `已保存 ${updates.length} 条修改`
    )
    pendingChanges.value = new Map()
    // 重新加载数据
    await loadGanttData()
  } finally {
    formLoading.value = false
  }
}

/** 刷新 */
async function handleRefresh() {
  pendingChanges.value = new Map()
  await loadGanttData()
}

/** 初始化 */
onMounted(loadGanttData)
</script>

<template>
  <DocAlert
    title="【生产】生产排产、工序流转卡"
    url="https://doc.iocoder.cn/mes/pro/schedule-card/"
  />

  <ContentWrap>
    <div class="mb-10px flex items-center justify-between">
      <span class="text-14px text-gray-500">
        可直接拖拽/拉伸任务条，或双击编辑开始时间和时长，修改后点击"批量保存"
      </span>
      <div>
        <ElBadge :value="pendingCount" :hidden="pendingCount === 0" class="mr-10px">
          <ElButton
            type="primary"
            @click="handleSave"
            :loading="formLoading"
            :disabled="pendingCount === 0"
          >
            批量保存
          </ElButton>
        </ElBadge>
        <ElButton @click="handleRefresh">刷新</ElButton>
      </div>
    </div>
    <GanttChart
      :tasks="taskList"
      :readonly="false"
      :height="ganttHeight"
      @task-update="handleTaskUpdate"
    />
  </ContentWrap>
</template>
