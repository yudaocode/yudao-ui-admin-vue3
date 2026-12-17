<!-- AI 工作流：运行记录。按工作流查看历史运行，可查看详情与停止运行中的记录 -->
<script setup lang="ts">
import type { AiWorkflowRunRespVO } from '@/api/ai1/workflow/run'
import { formatDateTime, formatMsDuration } from '@/utils/date'
import { getWorkflowRunPage, stopWorkflowRun } from '@/api/ai1/workflow/run'
import { DICT_TYPE, isAiWorkflowRunning, isAiWorkflowWaiting } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import WorkflowRunDetail from './workflow-run-detail.vue'

defineOptions({ name: 'AiWorkflowRunRecordList' })

const message = useMessage()
const visible = ref(false)
const workflowName = ref<string>() // 工作流名称，展示在标题中
const loading = ref(false)
const total = ref(0)
const list = ref<AiWorkflowRunRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  workflowId: undefined as number | undefined, // 工作流编号；为空时查看全部
  status: undefined as number | undefined, // 运行状态
  debug: undefined as boolean | undefined, // 运行类型：true 草稿调试，false 正式运行
  startTime: [] as string[] // 开始时间范围
})
let currentQuery = {} // 最近一次查询：只回填它的结果与加载状态，较早发出、较晚返回的结果丢弃
const detailVisible = ref(false) // 运行详情弹窗是否展示
const detailId = ref<number>() // 查看详情的运行编号

const title = computed(() => (workflowName.value ? `运行记录：${workflowName.value}` : '运行记录')) // 弹窗标题：指定工作流时带上名称

/** 查询列表 */
async function handleRefresh() {
  const current = (currentQuery = {})
  loading.value = true
  try {
    const data = await getWorkflowRunPage(queryParams)
    if (current !== currentQuery) {
      return
    }
    list.value = data.list
    total.value = data.total
  } catch {
    // 错误已由请求拦截器提示，这里不再抛出，保留当前列表
  } finally {
    if (current === currentQuery) {
      loading.value = false
    }
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置按钮操作：保留工作流范围，只清空状态、运行类型和时间筛选 */
function handleReset() {
  queryParams.status = undefined
  queryParams.debug = undefined
  queryParams.startTime = []
  handleQuery()
}

/** 打开运行记录；workflowId 为空时查看全部 */
function open(workflowId?: number, name?: string) {
  queryParams.workflowId = workflowId
  workflowName.value = name
  queryParams.status = undefined
  queryParams.debug = undefined
  queryParams.startTime = []
  queryParams.pageNo = 1
  list.value = []
  total.value = 0
  visible.value = true
  handleRefresh()
}

/** 查看运行详情：运行结束时刷新列表 */
function handleDetail(id: number) {
  detailId.value = id
  detailVisible.value = true
}

/** 停止运行：确认后停止并刷新列表；停止失败（例如已经结束）时也刷新，展示最新状态 */
async function handleStop(id: number) {
  try {
    await message.confirm('确认停止本次运行？已发出的模型请求不会撤回。')
  } catch {
    return
  }
  try {
    await stopWorkflowRun(id)
    message.success('已停止')
  } catch {
    // 错误已由请求拦截器提示（例如该运行已结束），这里不再抛出
  } finally {
    await handleRefresh()
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="visible" :title="title" width="1080px">
    <el-form inline :model="queryParams" class="-mb-15px">
      <el-form-item label="状态">
        <el-select v-model="queryParams.status" class="!w-140px" placeholder="全部" clearable>
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.AI_WORKFLOW_RUN_STATUS)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="运行类型">
        <el-select v-model="queryParams.debug" class="!w-140px" placeholder="全部" clearable>
          <el-option label="正式运行" :value="false" />
          <el-option label="草稿调试" :value="true" />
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
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" class="mt-15px" empty-text="暂无运行记录">
      <el-table-column label="运行编号" prop="id" width="100" />
      <el-table-column v-if="!queryParams.workflowId" label="工作流" min-width="140">
        <template #default="{ row }">{{ row.workflowName || `#${row.workflowId}` }}</template>
      </el-table-column>
      <el-table-column label="运行类型" width="120" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.version" type="success" size="small">
            正式运行 v{{ row.version }}
          </el-tag>
          <el-tag v-else type="info" size="small">草稿调试</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_WORKFLOW_RUN_STATUS" :value="row.status" />
        </template>
      </el-table-column>
      <el-table-column label="开始时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.startTime) }}</template>
      </el-table-column>
      <el-table-column label="耗时" width="90" align="right">
        <template #default="{ row }">{{ formatMsDuration(row.duration) }}</template>
      </el-table-column>
      <el-table-column label="错误信息" prop="errorMessage" min-width="200" show-overflow-tooltip />
      <el-table-column label="操作" width="110" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleDetail(row.id)">详情</el-button>
          <el-button
            v-if="isAiWorkflowRunning(row.status) || isAiWorkflowWaiting(row.status)"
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
      @pagination="handleRefresh"
    />
  </Dialog>

  <!-- 运行详情：查看某次运行的输入输出、节点执行与运行图回放 -->
  <Dialog v-model="detailVisible" :title="`运行详情 #${detailId ?? ''}`" width="960px">
    <WorkflowRunDetail
      v-if="detailVisible"
      :run-id="detailId"
      show-graph
      @finished="handleRefresh"
    />
  </Dialog>
</template>
