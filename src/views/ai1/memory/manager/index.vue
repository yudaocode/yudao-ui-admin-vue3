<!-- 长期记忆管理列表页 -->
<script setup lang="ts">
import type { AiAgentMemoryRespVO } from '@/api/ai1/memory'
import type { FormInstance } from 'element-plus'

import { dateTimeColumnFormatter } from '@/utils/date'
import { deleteMemory, deleteMemoryList, getMemoryPage } from '@/api/ai1/memory'
import { AgentSelect } from '@/views/ai1/agent/components'
import { UserSelect } from '@/views/system/user/components'

import MemoryDetail from './modules/detail.vue'
import MemoryForm from './modules/form.vue'

defineOptions({ name: 'AiMemory' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiAgentMemoryRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  agentId: undefined as number | undefined,
  userId: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMemoryPage(queryParams)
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

// TODO @AI：类似这种，是不是后续都放前面？记录到 agents md 里？
const formRef = ref<InstanceType<typeof MemoryForm>>()
/** 修改操作 */
function handleForm(id: number) {
  formRef.value?.open(id)
}

// TODO @AI：类似这种，是不是后续都放前面？记录到 agents md 里？
const detailRef = ref<InstanceType<typeof MemoryDetail>>()
/** 查看详情 */
function handleDetail(row: AiAgentMemoryRespVO) {
  detailRef.value?.open(row)
}

/** 删除按钮操作 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm('删除后将根据历史对话重新生成该记忆，是否确认删除？')
    // 发起删除
    await deleteMemory(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

const checkedIds = ref<number[]>([])
function handleRowCheckboxChange(rows: AiAgentMemoryRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除按钮操作 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm('删除后将根据历史对话重新生成所选记忆，是否确认删除？')
    // 发起批量删除
    await deleteMemoryList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="Memory 记忆" url="https://doc.iocoder.cn/ai/memory/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="Agent" prop="agentId">
        <AgentSelect v-model="queryParams.agentId" clearable class="!w-240px" />
      </el-form-item>
      <el-form-item label="用户" prop="userId">
        <div class="!w-240px">
          <UserSelect v-model="queryParams.userId" />
        </div>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['ai1:memory:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      @selection-change="handleRowCheckboxChange"
    >
      <el-table-column type="selection" width="55" />
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="Agent" align="center" prop="agentName" min-width="160">
        <template #default="scope">{{ scope.row.agentName || scope.row.agentId }}</template>
      </el-table-column>
      <el-table-column label="用户" align="center" prop="userNickname" min-width="140">
        <template #default="scope">{{ scope.row.userNickname || scope.row.userId }}</template>
      </el-table-column>
      <el-table-column label="已归档消息编号" align="center" prop="lastMessageId" width="140" />
      <el-table-column
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="180px" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['ai1:memory:query']"
          >
            查看
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['ai1:memory:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['ai1:memory:delete']"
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
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 详情弹窗 -->
  <MemoryDetail ref="detailRef" />
  <!-- 表单弹窗：修改 -->
  <MemoryForm ref="formRef" @success="handleRefresh" />
</template>
