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
          <el-card shadow="hover" class="h-full">
            <template #header>
              <div class="flex items-center justify-between">
                <span class="truncate font-600">{{ item.name }}</span>
                <el-tag size="small" type="info">{{ transportLabel(item.transport) }}</el-tag>
              </div>
            </template>
            <div class="h-44px overflow-hidden text-13px text-[var(--el-text-color-regular)]">
              {{ item.description || '暂无描述' }}
            </div>
            <div class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
              工具（{{ item.snapshotTools?.length ?? 0 }}）
            </div>
            <div class="mt-4px min-h-52px">
              <template v-if="item.snapshotTools?.length">
                <el-tooltip
                  v-for="tool in item.snapshotTools.slice(0, 6)"
                  :key="tool.name"
                  :content="tool.description || tool.title || tool.name"
                  placement="top"
                >
                  <el-tag size="small" class="mb-4px mr-4px">{{ tool.name }}</el-tag>
                </el-tooltip>
                <el-tag v-if="item.snapshotTools.length > 6" size="small" type="info">
                  +{{ item.snapshotTools.length - 6 }}
                </el-tag>
              </template>
              <span v-else class="text-12px text-[var(--el-text-color-placeholder)]">
                暂无可用工具
              </span>
            </div>
            <div class="mt-8px text-right">
              <el-button type="primary" plain size="small" @click="openDetail(item)">
                查看工具
              </el-button>
            </div>
          </el-card>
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

  <!-- 工具详情弹窗 -->
  <!-- TODO @AI：是不是也可以抽出来？ -->
  <Dialog :title="detail?.name || 'MCP 工具'" v-model="detailVisible" width="720px">
    <el-table
      :data="detail?.snapshotTools || []"
      :stripe="true"
      border
      max-height="420"
      :show-overflow-tooltip="true"
    >
      <template #empty>
        <el-empty description="暂无可用工具" />
      </template>
      <el-table-column label="序号" type="index" width="60" align="center" />
      <el-table-column label="工具名称" prop="name" min-width="140" align="center" />
      <el-table-column label="介绍" prop="description" min-width="220" align="center" />
    </el-table>
    <template #footer>
      <el-button @click="detailVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { McpApi, Mcp } from '@/api/ai/mcp'
import { AiMcpTransportOptions } from '@/views/ai/utils/constants'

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

/** 查看工具 */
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
