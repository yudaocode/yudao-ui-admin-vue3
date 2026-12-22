<!-- MCP 管理列表页：只负责查询和公开、不公开，新增、编辑、测试、授权在「MCP 配置」 -->
<script setup lang="ts">
import type { AiMcpRespVO } from '@/api/ai/mcp'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE, AiMcpTransportOptions } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getMcp, getMcpPage, updateMcpPublicStatus } from '@/api/ai/mcp'
import { formatMcpDisplayUrl } from '@/views/ai/utils'

import { McpPreview } from '../components'

defineOptions({ name: 'AiMcp' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiMcpRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  publicStatus: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMcpPage(queryParams)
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

const previewRef = ref<InstanceType<typeof McpPreview>>()
/** 预览：只读查看摘要与工具，不测试连接 */
function openPreview(id: number) {
  previewRef.value?.open(id)
}

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiMcpRespVO) {
  const publicStatus = !row.publicStatus
  try {
    await message.confirm(
      `确认要将MCP【${row.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`
    )
  } catch {
    return
  }
  await updateMcpPublicStatus(row.id!, publicStatus)
  message.success(t('common.operationSuccess'))
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="MCP 工具" url="https://doc.iocoder.cn/ai/mcp-client/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="82px"
    >
      <ElFormItem label="MCP 名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入MCP 名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="是否公开" prop="publicStatus">
        <ElSelect
          v-model="queryParams.publicStatus"
          placeholder="请选择是否公开"
          clearable
          class="!w-240px"
        >
          <ElOption label="已公开" :value="true" />
          <ElOption label="未公开" :value="false" />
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
      <ElTableColumn label="编号" align="center" prop="id" width="80" />
      <ElTableColumn label="MCP 名称" align="center" prop="name" min-width="140" />
      <ElTableColumn label="传输方式" align="center" prop="transport" min-width="170">
        <template #default="scope">
          {{
            AiMcpTransportOptions.find((item) => item.value === scope.row.transport)?.label ||
            scope.row.transport
          }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="服务地址" align="center" min-width="220">
        <template #default="scope">{{ formatMcpDisplayUrl(scope.row) }}</template>
      </ElTableColumn>
      <ElTableColumn label="允许 / 已发现工具" align="center" width="150">
        <template #default="scope">
          {{ scope.row.allowedTools?.length ?? 0 }} / {{ scope.row.toolSchemas?.length ?? 0 }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="描述" align="center" prop="description" min-width="140" />
      <ElTableColumn label="创建者" align="center" width="110">
        <template #default="scope">
          {{ scope.row.userId ? `用户#${scope.row.userId}` : '' }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="公开状态" align="center" width="100">
        <template #default="scope">
          <ElTag :type="scope.row.publicStatus ? 'success' : 'info'">
            {{ scope.row.publicStatus ? '已公开' : '未公开' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="引用 Agent" align="center" min-width="180">
        <template #default="scope">
          <template v-if="scope.row.agentNames?.length">
            <ElTag
              v-for="name in scope.row.agentNames.slice(0, 2)"
              :key="name"
              type="info"
              class="mr-4px"
            >
              {{ name }}
            </ElTag>
            <ElTooltip
              v-if="scope.row.agentNames.length > 2"
              :content="scope.row.agentNames.join('、')"
              placement="top"
            >
              <ElTag type="info">+{{ scope.row.agentNames.length - 2 }}</ElTag>
            </ElTooltip>
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="right" width="130" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="openPreview(scope.row.id)"
            v-hasPermi="['ai:mcp:query']"
          >
            预览
          </ElButton>
          <ElButton
            link
            :type="scope.row.publicStatus ? 'warning' : 'success'"
            @click="handlePublicStatus(scope.row)"
            v-hasPermi="['ai:mcp:public']"
          >
            {{ scope.row.publicStatus ? '不公开' : '公开' }}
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

  <!-- 只读预览弹窗：仅摘要与工具，不含请求头、配置，也不触发连接测试 -->
  <McpPreview ref="previewRef" :get-mcp="getMcp" />
</template>
