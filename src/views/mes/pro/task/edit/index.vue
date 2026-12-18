<!-- 生产排产甘特图编辑页 -->
<script lang="ts" setup>
import { getGanttTaskList, updateTask } from '@/api/mes/pro/task'

import { GanttChart } from '../components'

defineOptions({ name: 'MesProTaskGanttEdit' })

const message = useMessage()
const formLoading = ref(false)
const taskList = ref<any[]>([]) // 甘特图任务数据

const pendingChanges = ref(new Map<number, any>()) // 待保存的修改 Map<taskId, changeData>
const pendingCount = computed(() => pendingChanges.value.size)
const ganttHeight = computed(() => window.innerHeight - 180)

/** 加载甘特图数据 */
async function loadGanttData() {
  taskList.value = await getGanttTaskList({})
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
    const promises = Array.from(pendingChanges.value.values()).map((change) =>
      updateTask({
        id: change.id,
        startTime: change.startTime,
        endTime: change.endTime,
        duration: change.duration
      } as any)
    )
    await Promise.all(promises)
    message.success(`已保存 ${pendingChanges.value.size} 条修改`)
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
        <el-badge :value="pendingCount" :hidden="pendingCount === 0" class="mr-10px">
          <el-button
            type="primary"
            @click="handleSave"
            :loading="formLoading"
            :disabled="pendingCount === 0"
          >
            批量保存
          </el-button>
        </el-badge>
        <el-button @click="handleRefresh">刷新</el-button>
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
