<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  AiAutomationLogPageReqVO,
  AiAutomationLogRespVO,
  AiAutomationRespVO
} from '@/api/ai/automation'

import { getAutomationLogPage } from '@/api/ai/automation'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter, formatMsDuration } from '@/utils/date'
import { formatAutomationLogSummary } from '@/views/ai/utils'
import { WorkflowRunDetail } from '@/views/ai/workflow/components'

defineOptions({ name: 'AiAutomationLogList' })

const router = useRouter()
const tagsViewStore = useTagsViewStore()

const dialogVisible = ref(false)
const title = ref('')
const loading = ref(false)
const total = ref(0)
const list = ref<AiAutomationLogRespVO[]>([])
const queryParams = reactive<AiAutomationLogPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  automationId: 0,
  status: undefined,
  triggerMode: undefined
})
const queryFormRef = ref<FormInstance>()
const runVisible = ref(false)
const runId = ref<number>() // 查看的工作流运行编号

/** 打开弹窗 */
function open(row: AiAutomationRespVO) {
  title.value = `执行日志：${row.name}`
  queryParams.automationId = row.id
  queryParams.pageNo = 1
  queryParams.status = undefined
  queryParams.triggerMode = undefined
  list.value = []
  total.value = 0
  dialogVisible.value = true
  handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAutomationLogPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看对话：会话页已缓存时带一次性参数 open，重新定位到该会话 */
function handleSession(sessionId: number) {
  const cached = tagsViewStore.getVisitedViews.some(
    (view) => view.name === 'AiSession' && !view.meta?.noCache
  )
  const query: Record<string, string> = { id: String(sessionId) }
  if (cached) {
    query.open = '1'
  }
  dialogVisible.value = false
  router.push({ name: 'AiSession', query })
}

/** 查看工作流运行详情 */
function handleWorkflowRun(id: number) {
  runId.value = id
  runVisible.value = true
}

/** 供父组件打开执行日志弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="1000px">
    <!-- 搜索 -->
    <ElForm ref="queryFormRef" class="-mb-15px" :model="queryParams" :inline="true">
      <ElFormItem label="执行状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择执行状态"
          clearable
          class="!w-160px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_AUTOMATION_LOG_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="触发方式" prop="triggerMode">
        <ElSelect
          v-model="queryParams.triggerMode"
          placeholder="请选择触发方式"
          clearable
          class="!w-160px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_AUTOMATION_TRIGGER_MODE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>

    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list" class="mt-15px">
      <ElTableColumn label="日志编号" align="center" prop="id" width="100" />
      <ElTableColumn label="触发方式" align="center" prop="triggerMode" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_AUTOMATION_TRIGGER_MODE" :value="scope.row.triggerMode" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="执行状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_AUTOMATION_LOG_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="开始时间"
        align="center"
        prop="startTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="执行时长" align="center" prop="durationMs" width="100">
        <template #default="scope">{{ formatMsDuration(scope.row.durationMs) }}</template>
      </ElTableColumn>
      <ElTableColumn label="结果摘要" min-width="240" show-overflow-tooltip>
        <template #default="scope">{{ formatAutomationLogSummary(scope.row) }}</template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="100" fixed="right">
        <template #default="scope">
          <ElButton
            v-if="scope.row.refSessionId"
            link
            type="primary"
            @click="handleSession(scope.row.refSessionId)"
          >
            查看对话
          </ElButton>
          <ElButton
            v-else-if="scope.row.refWorkflowRunId"
            link
            type="primary"
            @click="handleWorkflowRun(scope.row.refWorkflowRunId)"
          >
            查看运行
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </Dialog>

  <!-- 工作流运行详情 -->
  <Dialog v-model="runVisible" :title="`运行详情 #${runId ?? ''}`" width="960px">
    <WorkflowRunDetail v-if="runVisible" :run-id="runId" show-graph />
  </Dialog>
</template>
