<!-- AI 沙箱实例：全部配置下的实例（容器），可按沙箱配置、状态筛选；已回收的实例仍可查 -->
<script setup lang="ts">
import type { AiSandboxConfigRespVO } from '@/api/ai/sandbox'
import type { AiSandboxInstanceRespVO } from '@/api/ai/sandbox/instance'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getSandboxInstancePage } from '@/api/ai/sandbox/instance'

import { SandboxConfigSelect } from '../components'

defineOptions({ name: 'AiSandboxInstanceList' })

const props = defineProps<{
  sandboxConfigId?: number // 预填的沙箱配置：从配置列表「查看容器」进入时带入
}>()

const router = useRouter()

const loading = ref(true)
const list = ref<AiSandboxInstanceRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  sandboxConfigId: undefined as number | undefined,
  status: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()
const sandboxConfigSelectRef = ref<InstanceType<typeof SandboxConfigSelect>>() // 沙箱配置筛选：含已停用

/** 沙箱配置名称：已删除时显示编号 */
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
    const data = await getSandboxInstancePage(queryParams)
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

/** 查看会话：在会话管理中按配置与实例筛选 */
function openSession(row: AiSandboxInstanceRespVO) {
  router.push({
    name: 'AiSessionManager',
    query: { sandboxConfigId: String(row.sandboxConfigId), sandboxInstanceId: String(row.id) }
  })
}

/** 初始化 */
onMounted(() => {
  queryParams.sandboxConfigId = props.sandboxConfigId
  handleRefresh()
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="沙箱配置" prop="sandboxConfigId">
        <SandboxConfigSelect
          ref="sandboxConfigSelectRef"
          v-model="queryParams.sandboxConfigId"
          admin
          clearable
          placeholder="全部配置"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="全部状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_SANDBOX_INSTANCE_STATUS)"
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
      <ElTableColumn label="实例编号" align="center" prop="id" width="90" />
      <ElTableColumn label="沙箱配置" align="center" prop="sandboxConfigId" min-width="140">
        <template #default="scope">
          {{ getSandboxConfigName(scope.row.sandboxConfigId) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_SANDBOX_INSTANCE_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="容器" align="center" prop="containerId" width="130">
        <template #default="scope">
          <span v-if="scope.row.containerId">{{ scope.row.containerId.slice(0, 12) }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="模式" align="center" width="80">
        <template #default="scope">
          <ElTag v-if="scope.row.shared" type="warning" size="small">共享</ElTag>
          <ElTag v-else type="info" size="small">独立</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="会话" align="left" min-width="200" :show-overflow-tooltip="false">
        <template #default="scope">
          <template v-if="scope.row.sessions?.length">
            <div v-for="session in scope.row.sessions" :key="session.id" class="truncate">
              {{ session.title || `会话#${session.id}` }}
            </div>
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn label="用户" align="center" min-width="110">
        <template #default="scope">
          {{ scope.row.userNickname || (scope.row.userId ? `用户#${scope.row.userId}` : '-') }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="Agent" align="center" min-width="120">
        <template #default="scope">{{ scope.row.agentName || scope.row.agentId }}</template>
      </ElTableColumn>
      <ElTableColumn
        label="最后活跃"
        align="center"
        prop="lastActiveTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="宿主目录" align="left" prop="workspacePath" min-width="200">
        <template #default="scope">
          <span v-if="scope.row.workspacePath">{{ scope.row.workspacePath }}</span>
          <span v-else class="text-[var(--el-text-color-secondary)]">已清理</span>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="90" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            :disabled="!scope.row.sessions?.length"
            @click="openSession(scope.row)"
            v-hasPermi="['ai:session:query']"
          >
            查看会话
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
</template>
