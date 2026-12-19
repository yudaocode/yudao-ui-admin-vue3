<!-- MCP 市场页 -->
<script setup lang="ts">
import type { AiMcpRespVO } from '@/api/ai/mcp'
import type { FormInstance } from 'element-plus'

import { getMcpMarketPage } from '@/api/ai/mcp'
import { AiMcpTransportOptions } from '@/utils/constants'
import { MarketCard } from '@/views/ai/components'

import { McpToolTable } from '../components'

defineOptions({ name: 'AiMcpMarket' })

const loading = ref(true)
const list = ref<AiMcpRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined
})
const queryFormRef = ref<FormInstance>()
const detailVisible = ref(false)
const detail = ref<AiMcpRespVO>()

/** 传输方式名称 */
function transportLabel(transport: string) {
  return AiMcpTransportOptions.find((item) => item.value === transport)?.label || transport
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMcpMarketPage(queryParams)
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

/** 查看 Tool */
function handleDetail(item: AiMcpRespVO) {
  detail.value = item
  detailVisible.value = true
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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 卡片列表 -->
  <ContentWrap>
    <div v-loading="loading" class="min-h-200px">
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
                <Icon icon="ep:tools" :size="12" /> {{ item.toolSchemas?.length ?? 0 }} 个 Tool
              </span>
            </template>
            <template #actions>
              <el-button type="primary" link @click="handleDetail(item)">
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
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- Tool 详情弹窗 -->
  <Dialog :title="detail?.name || 'MCP Tool'" v-model="detailVisible" width="720px">
    <McpToolTable :tools="detail?.toolSchemas" :max-height="420" />
    <template #footer>
      <el-button @click="detailVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
