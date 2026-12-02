<!-- AI 工作流：运行记录。按工作流查看历史运行，可查看详情与停止运行中的记录 -->
<template>
  <Dialog v-model="visible" :title="title" width="960px">
    <el-form inline :model="queryParams" class="-mb-15px">
      <el-form-item label="状态">
        <el-select v-model="queryParams.status" class="!w-140px" placeholder="全部" clearable>
          <el-option
            v-for="item in WORKFLOW_RUN_STATUS_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="开始时间">
        <el-date-picker
          v-model="queryParams.startTime"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-340px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" class="mt-15px" empty-text="暂无运行记录">
      <el-table-column label="运行编号" prop="id" width="100" />
      <el-table-column v-if="!queryParams.workflowId" label="工作流" min-width="140">
        <template #default="{ row }">{{ row.workflowName || `#${row.workflowId}` }}</template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="getWorkflowRunStatusOption(row.status)?.type">
            {{ getWorkflowRunStatusOption(row.status)?.label ?? row.status }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="开始时间" width="170">
        <template #default="{ row }">{{ formatDate(row.startTime) }}</template>
      </el-table-column>
      <el-table-column label="耗时" width="90" align="right">
        <template #default="{ row }">{{ formatWorkflowRunDuration(row.duration) }}</template>
      </el-table-column>
      <el-table-column label="错误信息" prop="errorMessage" min-width="200" show-overflow-tooltip />
      <el-table-column label="操作" width="110" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDetail(row.id)">详情</el-button>
          <el-button
            v-if="isWorkflowRunning(row.status)"
            v-hasPermi="['ai1:workflow:test']"
            link
            type="danger"
            @click="handleStop(row.id)"
          >
            停止
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="getList"
    />
  </Dialog>

  <!-- TODO @AI：注释； -->
  <Dialog v-model="detailVisible" :title="`运行详情 #${detailId ?? ''}`" width="960px">
    <WorkflowRunDetail v-if="detailVisible" :run-id="detailId" show-graph @finished="getList" />
  </Dialog>
</template>

<script setup lang="ts">
import { formatDate } from '@/utils/formatTime'
import { WorkflowRunApi, type WorkflowRunVO } from '@/api/ai1/workflow/run'
import WorkflowRunDetail from './WorkflowRunDetail.vue'
import {
  WORKFLOW_RUN_STATUS_OPTIONS,
  formatWorkflowRunDuration,
  getWorkflowRunStatusOption,
  isWorkflowRunning
} from './constants'

/** AI 工作流：运行记录 */
defineOptions({ name: 'AiWorkflowRunRecordDialog' })

const message = useMessage()
const visible = ref(false)
const workflowName = ref<string>()
const loading = ref(false)
const total = ref(0)
const list = ref<WorkflowRunVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  workflowId: undefined as number | undefined,
  status: undefined as number | undefined,
  startTime: [] as string[]
})
const detailVisible = ref(false)
const detailId = ref<number>()

const title = computed(() => (workflowName.value ? `运行记录：${workflowName.value}` : '运行记录'))

const getList = async () => {
  loading.value = true
  try {
    const data = await WorkflowRunApi.getWorkflowRunPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

const resetQuery = () => {
  queryParams.status = undefined
  queryParams.startTime = []
  handleQuery()
}

/** 打开运行记录；workflowId 为空时查看全部 */
const open = (workflowId?: number, name?: string) => {
  queryParams.workflowId = workflowId
  workflowName.value = name
  queryParams.status = undefined
  queryParams.startTime = []
  queryParams.pageNo = 1
  list.value = []
  visible.value = true
  getList()
}

const openDetail = (id: number) => {
  detailId.value = id
  detailVisible.value = true
}

const handleStop = async (id: number) => {
  try {
    await message.confirm('确认停止本次运行？已发出的模型请求不会撤回。')
  } catch {
    return
  }
  await WorkflowRunApi.stopWorkflowRun(id)
  message.success('已停止')
  await getList()
}

defineExpose({ open })
</script>
