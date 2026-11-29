<template>
  <ContentWrap>
    <el-form inline :model="queryParams" class="-mb-15px">
      <el-form-item label="流程名称">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          placeholder="请输入流程名称"
          clearable
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"> <Icon icon="ep:search" class="mr-5px" /> 搜索 </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>
  <ContentWrap>
    <el-table v-loading="loading" :data="list" empty-text="暂无启用的工作流">
      <el-table-column label="流程名称" prop="name" min-width="180" />
      <el-table-column label="流程标识" prop="code" min-width="150" />
      <el-table-column label="备注" prop="remark" min-width="220" show-overflow-tooltip />
      <el-table-column label="操作" align="right" width="96">
        <template #default="{ row }">
          <el-button v-hasPermi="['ai1:workflow:test']" link type="primary" @click="openRun(row)">
            运行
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
  </ContentWrap>

  <Dialog v-model="runVisible" title="运行工作流" width="640px">
    <el-form label-width="80px" :disabled="running">
      <el-form-item label="流程名称">{{ selectedWorkflow?.name }}</el-form-item>
      <el-form-item label="输入参数">
        <el-input v-model="parameters" type="textarea" :rows="6" placeholder="请输入 JSON 对象" />
      </el-form-item>
      <el-form-item v-if="result !== undefined" label="执行结果">
        <pre class="m-0 max-h-300px w-full overflow-auto whitespace-pre-wrap break-words">{{
          JSON.stringify(result, null, 2)
        }}</pre>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" :loading="running" @click="handleRun">运行</el-button>
      <el-button :disabled="running" @click="runVisible = false">关闭</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { CommonStatusEnum } from '@/utils/constants'
import * as WorkflowApi from '@/api/ai1/workflow'

defineOptions({ name: 'AiWorkflow' })

interface WorkflowRow {
  id: number
  name: string
  code: string
  remark?: string
}

const message = useMessage()
const queryParams = reactive({ name: '', pageNo: 1, pageSize: 10, status: CommonStatusEnum.ENABLE })
const loading = ref(false)
const total = ref(0)
const list = ref<WorkflowRow[]>([])
const selectedWorkflow = ref<WorkflowRow>()
const runVisible = ref(false)
const running = ref(false)
const parameters = ref('{}')
const result = ref<unknown>()

/** 加载启用的工作流 */
const getList = async () => {
  loading.value = true
  try {
    const data = await WorkflowApi.getWorkflowPage(queryParams)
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

const openRun = (workflow: WorkflowRow) => {
  selectedWorkflow.value = workflow
  parameters.value = '{}'
  result.value = undefined
  runVisible.value = true
}

/** 按保存的工作流定义运行 */
const handleRun = async () => {
  if (!selectedWorkflow.value) {
    return
  }
  let params: Record<string, unknown>
  try {
    params = JSON.parse(parameters.value || '{}')
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      message.warning('输入参数必须是 JSON 对象')
      return
    }
  } catch {
    message.warning('输入参数不是有效的 JSON')
    return
  }
  running.value = true
  result.value = undefined
  try {
    result.value = await WorkflowApi.testWorkflow({ id: selectedWorkflow.value.id, params })
  } finally {
    running.value = false
  }
}

onMounted(getList)
</script>
