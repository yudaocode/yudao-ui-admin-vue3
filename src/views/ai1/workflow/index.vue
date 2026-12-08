<template>
  <doc-alert title="AI 工作流" url="https://doc.iocoder.cn/ai/workflow/" />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="流程标识" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入流程标识"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="流程名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入流程名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="openForm('create')"
          v-hasPermi="['ai1:workflow:create']"
        >
          <Icon icon="ep:plus" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="编号" align="center" prop="id" />
      <el-table-column label="流程标识" align="center" prop="code" />
      <el-table-column label="流程名称" align="center" prop="name" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
      />
      <el-table-column label="备注" align="center" prop="remark" />
      <el-table-column label="状态" align="center" key="status">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="right" fixed="right" min-width="200">
        <template #default="scope">
          <el-button
            type="primary"
            link
            :disabled="scope.row.status !== CommonStatusEnum.ENABLE"
            @click="openRun(scope.row)"
            v-hasPermi="['ai1:workflow:test']"
          >
            运行
          </el-button>
          <el-button
            type="primary"
            link
            @click="recordListRef?.open(scope.row.id, scope.row.name)"
            v-hasPermi="['ai1:workflow:query']"
          >
            运行记录
          </el-button>
          <el-button
            type="primary"
            link
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['ai1:workflow:update']"
          >
            修改
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['ai1:workflow:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 运行抽屉：运行已保存的工作流定义 -->
  <WorkflowRunDrawer ref="runDrawerRef" />
  <!-- 运行记录：查看工作流的历史运行 -->
  <WorkflowRunRecordList ref="recordListRef" />
</template>

<script setup lang="ts">
import type { AiWorkflowRespVO } from '@/api/ai1/workflow'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { deleteWorkflow, getWorkflow, getWorkflowPage } from '@/api/ai1/workflow'
import { dateFormatter } from '@/utils/formatTime'
import WorkflowRunDrawer from './components/workflow-run-drawer.vue'
import WorkflowRunRecordList from './components/workflow-run-record-list.vue'
import { parseWorkflowGraph } from './utils/graph'

defineOptions({ name: 'AiWorkflow' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const { push } = useRouter() // 路由

const loading = ref(true) // 列表的加载中
const list = ref<AiWorkflowRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  code: '',
  name: '',
  status: undefined,
  createTime: []
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getWorkflowPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await deleteWorkflow(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 添加/修改操作 */
const openForm = async (type: string, id?: number) => {
  if (type === 'create') {
    await push({ name: 'AiWorkflowCreate' })
  } else {
    await push({
      name: 'AiWorkflowUpdate',
      params: { id, type }
    })
  }
}

const runDrawerRef = ref<InstanceType<typeof WorkflowRunDrawer>>()
const recordListRef = ref<InstanceType<typeof WorkflowRunRecordList>>()

/** 运行已保存的工作流：读取保存的图，按开始节点参数填写后运行 */
const openRun = async (row: { id: number; name: string }) => {
  const workflow = await getWorkflow(row.id)
  runDrawerRef.value?.open({
    mode: 'run',
    graph: parseWorkflowGraph(workflow.graph),
    workflowId: row.id,
    workflowName: row.name
  })
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
