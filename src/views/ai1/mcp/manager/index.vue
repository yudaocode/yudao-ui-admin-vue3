<!-- MCP 管理列表页：只负责查询和公开、不公开，新增、编辑、测试、授权在「MCP 配置」 -->
<script setup lang="ts">
import type { AiMcpRespVO } from '@/api/ai1/mcp'

import { DICT_TYPE, AiMcpTransportOptions } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getMcp, getMcpPage, updateMcpPublicStatus } from '@/api/ai1/mcp'
import { formatMcpDisplayUrl } from '@/views/ai1/utils'

import { McpPreview } from '../components'
import type { FormInstance } from 'element-plus'

defineOptions({ name: 'AiMcp' })

const message = useMessage()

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
    await updateMcpPublicStatus(row.id!, publicStatus)
    message.success('操作成功')
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="MCP 工具" url="https://doc.iocoder.cn/ai/mcp-client/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="82px"
    >
      <el-form-item label="MCP 名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入MCP 名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="是否公开" prop="publicStatus">
        <el-select
          v-model="queryParams.publicStatus"
          placeholder="请选择是否公开"
          clearable
          class="!w-240px"
        >
          <el-option label="已公开" :value="true" />
          <el-option label="未公开" :value="false" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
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
    >
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="MCP 名称" align="center" prop="name" min-width="140" />
      <el-table-column label="传输方式" align="center" prop="transport" min-width="170">
        <template #default="scope">
          {{
            AiMcpTransportOptions.find((item) => item.value === scope.row.transport)?.label ||
            scope.row.transport
          }}
        </template>
      </el-table-column>
      <el-table-column label="服务地址" align="center" min-width="220">
        <template #default="scope">{{ formatMcpDisplayUrl(scope.row) }}</template>
      </el-table-column>
      <el-table-column label="允许 / 已发现工具" align="center" width="150">
        <template #default="scope">
          {{ scope.row.allowedTools?.length ?? 0 }} / {{ scope.row.snapshotTools?.length ?? 0 }}
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="描述" align="center" prop="description" min-width="140" />
      <el-table-column label="创建者" align="center" width="110">
        <template #default="scope">
          {{ scope.row.userId ? `用户#${scope.row.userId}` : '' }}
        </template>
      </el-table-column>
      <el-table-column label="公开状态" align="center" width="100">
        <template #default="scope">
          <el-tag :type="scope.row.publicStatus ? 'success' : 'info'">
            {{ scope.row.publicStatus ? '已公开' : '未公开' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="引用 Agent" align="center" min-width="180">
        <template #default="scope">
          <template v-if="scope.row.agentNames?.length">
            <el-tag
              v-for="name in scope.row.agentNames.slice(0, 2)"
              :key="name"
              type="info"
              class="mr-4px"
            >
              {{ name }}
            </el-tag>
            <el-tooltip
              v-if="scope.row.agentNames.length > 2"
              :content="scope.row.agentNames.join('、')"
              placement="top"
            >
              <el-tag type="info">+{{ scope.row.agentNames.length - 2 }}</el-tag>
            </el-tooltip>
          </template>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="130" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openPreview(scope.row.id)"
            v-hasPermi="['ai1:mcp:query']"
          >
            预览
          </el-button>
          <el-button
            link
            :type="scope.row.publicStatus ? 'warning' : 'success'"
            @click="handlePublicStatus(scope.row)"
            v-hasPermi="['ai1:mcp:public']"
          >
            {{ scope.row.publicStatus ? '不公开' : '公开' }}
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

  <!-- 只读预览弹窗：仅摘要与工具，不含请求头、配置，也不触发连接测试 -->
  <McpPreview ref="previewRef" :get-mcp="getMcp" />
</template>
