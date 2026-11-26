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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 卡片列表 -->
  <ContentWrap>
    <div v-loading="loading" class="min-h-200px">
      <el-empty v-if="!loading && list.length === 0" description="暂无公开的 MCP" />
      <el-row :gutter="16">
        <el-col
          v-for="item in list"
          :key="item.id"
          :xs="24"
          :sm="12"
          :lg="8"
          :xl="6"
          class="mb-16px"
        >
          <!-- Tool 只展示数量，完整列表经「查看 Tool」弹窗 -->
          <MarketCard :title="item.name" :description="item.description" icon="ep:connection">
            <template #meta>
              <el-tag size="small" type="info">{{ transportLabel(item.transport) }}</el-tag>
              <span class="flex items-center gap-2px">
                <Icon icon="ep:tools" :size="12" /> {{ item.snapshotTools?.length ?? 0 }} 个 Tool
              </span>
            </template>
            <template #actions>
              <el-button type="primary" link @click="openDetail(item)">
                <Icon icon="ep:view" class="mr-4px" /> 查看 Tool
              </el-button>
            </template>
          </MarketCard>
        </el-col>
      </el-row>
    </div>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :page-sizes="[12, 24, 48]"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- Tool 详情弹窗 -->
  <Dialog :title="detail?.name || 'MCP Tool'" v-model="detailVisible" width="720px">
    <McpToolTable :tools="detail?.snapshotTools" :max-height="420" />
    <template #footer>
      <el-button @click="detailVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { McpApi, Mcp } from '@/api/ai/mcp'
import { AiMcpTransportOptions } from '@/views/ai/utils/constants'
import McpToolTable from '../components/McpToolTable.vue'
import MarketCard from '@/views/ai/components/MarketCard.vue'

/** AI MCP 市场 */
defineOptions({ name: 'AiMcpMarket' })

const loading = ref(true) // 列表的加载中
const list = ref<Mcp[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 传输方式名称 */
const transportLabel = (transport: string) =>
  AiMcpTransportOptions.find((item) => item.value === transport)?.label || transport

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await McpApi.getMcpMarketPage(queryParams)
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

/** 查看 Tool */
const detailVisible = ref(false)
const detail = ref<Mcp>()
const openDetail = (item: Mcp) => {
  detail.value = item
  detailVisible.value = true
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
