<!-- 会话管理列表页 -->
<script setup lang="ts">
import type { AiSessionRespVO } from '@/api/ai/session'
import type { AiSandboxConfigRespVO } from '@/api/ai/sandbox'
import type { FormInstance } from 'element-plus'

import { parseId } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { getSessionPage } from '@/api/ai/session'
import { AgentSelect } from '@/views/ai/agent/components'
import { SandboxConfigSelect } from '@/views/ai/sandbox/components'
import { UserSelect } from '@/views/system/user/components'

import SessionDetail from './modules/detail.vue'

defineOptions({ name: 'AiSessionManager' })

const route = useRoute()

const loading = ref(true)
const list = ref<AiSessionRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  agentId: undefined as number | undefined,
  title: undefined as string | undefined,
  userId: undefined as number | undefined,
  sandboxConfigId: undefined as number | undefined,
  sandboxInstanceId: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()
const sandboxQueryable = checkPermi(['ai:sandbox:query']) // 沙箱配置筛选：有沙箱查询权限时展示
const sandboxConfigSelectRef = ref<InstanceType<typeof SandboxConfigSelect>>() // 沙箱配置筛选：含已停用

/** 沙箱配置名称：已删除或无权查看时显示编号 */
function getSandboxConfigName(id: number) {
  return (
    sandboxConfigSelectRef.value?.list.find((item: AiSandboxConfigRespVO) => item.id === id)
      ?.name || `配置#${id}`
  )
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSessionPage(queryParams)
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

/** 页面缓存时，从沙箱配置、沙箱实例列表再次跳转：清空之前的条件，只按新的参数筛选 */
watch(
  () => [route.query.sandboxConfigId, route.query.sandboxInstanceId],
  ([sandboxConfigId, sandboxInstanceId]) => {
    // 1. 离开本页，或跳转不带沙箱参数（如从菜单进入）时，保留当前条件
    if (route.name !== 'AiSessionManager' || (!sandboxConfigId && !sandboxInstanceId)) {
      return
    }
    // 2. 清空之前的条件
    queryFormRef.value?.resetFields()
    // 3. 按新的跳转参数筛选
    queryParams.sandboxConfigId = parseId(sandboxConfigId as string) || undefined
    queryParams.sandboxInstanceId = parseId(sandboxInstanceId as string) || undefined
    handleQuery()
  }
)

const detailRef = ref<InstanceType<typeof SessionDetail>>()
/** 查看会话明细 */
function handleDetail(row: AiSessionRespVO) {
  detailRef.value?.open(row)
}

/** 初始化 */
onMounted(() => {
  // 跳转参数在表单初始化后再赋值：resetFields 恢复为空，重置时一并清空
  queryParams.agentId = parseId(route.query.agentId) || undefined // 从 Agent 管理跳转时预选
  queryParams.sandboxConfigId = parseId(route.query.sandboxConfigId) || undefined // 从沙箱配置列表跳转时预填
  queryParams.sandboxInstanceId = parseId(route.query.sandboxInstanceId) || undefined // 从沙箱实例列表跳转时按实例缩小范围
  handleRefresh()
})
</script>

<template>
  <DocAlert title="Agent 对话" url="https://doc.iocoder.cn/ai/session/" />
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
      <ElFormItem label="标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          placeholder="请输入标题"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="用户" prop="userId">
        <div class="!w-240px">
          <UserSelect v-model="queryParams.userId" />
        </div>
      </ElFormItem>
      <ElFormItem v-if="sandboxQueryable" label="沙箱配置" prop="sandboxConfigId">
        <SandboxConfigSelect
          ref="sandboxConfigSelectRef"
          v-model="queryParams.sandboxConfigId"
          admin
          clearable
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem v-if="sandboxQueryable" label="沙箱实例" prop="sandboxInstanceId">
        <ElInput
          v-model="queryParams.sandboxInstanceId"
          placeholder="请输入沙箱实例编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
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
    >
      <ElTableColumn label="编号" align="center" prop="id" width="80" />
      <ElTableColumn label="Agent" align="center" prop="agentName" min-width="160">
        <template #default="scope">{{ scope.row.agentName || scope.row.agentId }}</template>
      </ElTableColumn>
      <ElTableColumn label="标题" align="left" prop="title" min-width="220" />
      <ElTableColumn label="会话模型" align="center" min-width="140">
        <template #default="scope">
          <span v-if="scope.row.modelName">{{ scope.row.modelName }}</span>
          <span v-else class="text-[var(--el-text-color-secondary)]">Agent 默认模型</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="消息数" align="center" prop="messageCount" width="90" />
      <ElTableColumn label="沙箱" align="center" min-width="150">
        <template #default="scope">
          <template v-if="scope.row.sandboxConfigId">
            {{ getSandboxConfigName(scope.row.sandboxConfigId) }}
            <span v-if="scope.row.sandboxInstanceId" class="text-[var(--el-text-color-secondary)]">
              · 实例#{{ scope.row.sandboxInstanceId }}
            </span>
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn label="用户" align="center" prop="userNickname" min-width="140">
        <template #default="scope">{{ scope.row.userNickname || scope.row.userId }}</template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn
        label="最近活跃"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="right" width="120px" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['ai:session:query']"
          >
            查看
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

  <!-- 会话明细弹窗 -->
  <SessionDetail ref="detailRef" />
</template>
