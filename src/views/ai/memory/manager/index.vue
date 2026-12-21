<!-- 长期记忆管理列表页 -->
<script setup lang="ts">
import type { AiAgentMemoryRespVO } from '@/api/ai/memory'
import type { FormInstance } from 'element-plus'

import { dateTimeColumnFormatter } from '@/utils/date'
import { deleteMemory, deleteMemoryList, getMemoryPage } from '@/api/ai/memory'
import { AgentSelect } from '@/views/ai/agent/components'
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
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof MemoryForm>>()
const detailRef = ref<InstanceType<typeof MemoryDetail>>()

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

/** 修改操作 */
function handleForm(id: number) {
  formRef.value?.open(id)
}

/** 查看详情 */
function handleDetail(row: AiAgentMemoryRespVO) {
  detailRef.value?.open(row)
}

/** 删除按钮操作 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm('删除后将根据历史对话重新生成该记忆，是否确认删除？')
  } catch {
    return
  }
  // 发起删除
  await deleteMemory(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的记忆编号 */
function handleRowCheckboxChange(rows: AiAgentMemoryRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除按钮操作 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm('删除后将根据历史对话重新生成所选记忆，是否确认删除？')
  } catch {
    return
  }
  // 发起批量删除
  await deleteMemoryList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="Memory 记忆" url="https://doc.iocoder.cn/ai/memory/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="Agent" prop="agentId">
        <AgentSelect v-model="queryParams.agentId" clearable class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="用户" prop="userId">
        <div class="!w-240px">
          <UserSelect v-model="queryParams.userId" />
        </div>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['ai:memory:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      @selection-change="handleRowCheckboxChange"
    >
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="编号" align="center" prop="id" width="80" />
      <ElTableColumn label="Agent" align="center" prop="agentName" min-width="160">
        <template #default="scope">{{ scope.row.agentName || scope.row.agentId }}</template>
      </ElTableColumn>
      <ElTableColumn label="用户" align="center" prop="userNickname" min-width="140">
        <template #default="scope">{{ scope.row.userNickname || scope.row.userId }}</template>
      </ElTableColumn>
      <ElTableColumn label="已归档消息编号" align="center" prop="lastMessageId" width="140" />
      <ElTableColumn
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="right" width="180px" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['ai:memory:query']"
          >
            查看
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['ai:memory:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['ai:memory:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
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
