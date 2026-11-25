<template>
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
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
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
      <el-table-column label="最近失败" align="center" min-width="150">
        <template #default="scope">
          <el-tooltip v-if="scope.row.lastFailureMessage" :content="scope.row.lastFailureMessage">
            <el-tag type="danger">{{ formatDate(scope.row.lastFailureTime) }}</el-tag>
          </el-tooltip>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="描述" align="center" prop="description" min-width="140" />
      <el-table-column label="创建者" align="center" width="110">
        <template #default="scope">
          {{ scope.row.userId ? `用户#${scope.row.userId}` : '-' }}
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
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openPreview(scope.row.id)"
            v-hasPermi="['ai:mcp:query']"
          >
            预览
          </el-button>
          <el-button
            link
            :type="scope.row.publicStatus ? 'warning' : 'success'"
            @click="handlePublicStatus(scope.row)"
            v-hasPermi="['ai:mcp:public']"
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 只读预览弹窗：仅摘要与工具，不含请求头、配置，也不触发连接测试 -->
  <McpPreview ref="previewRef" :get-mcp="McpApi.getMcp" />
</template>

<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { dateFormatter, formatDate } from '@/utils/formatTime'
import { McpApi, Mcp } from '@/api/ai/mcp'
import { AiMcpTransportOptions } from '@/views/ai/utils/constants'
import { formatMcpDisplayUrl } from '@/views/ai/utils/utils'
import McpPreview from '../components/McpPreview.vue'

/** 控制台 MCP 管理：只保留查询与公开/不公开；新建、编辑、测试、授权由用户在【MCP 配置】完成 */
defineOptions({ name: 'AiMcp' })

const message = useMessage() // 消息弹窗

const loading = ref(true) // 列表的加载中
const list = ref<Mcp[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  publicStatus: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await McpApi.getMcpPage(queryParams)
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

/** 预览：只读查看摘要与工具，不测试连接 */
const previewRef = ref()
const openPreview = (id: number) => {
  previewRef.value.open(id)
}

/** 公开 / 不公开 */
const handlePublicStatus = async (row: Mcp) => {
  const publicStatus = !row.publicStatus
  try {
    await message.confirm(`确认要将MCP【${row.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`)
    await McpApi.updateMcpPublicStatus(row.id!, publicStatus)
    message.success('操作成功')
    await getList()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
