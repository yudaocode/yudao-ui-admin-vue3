<!-- AI 工具市场：浏览已公开的工具，只读预览 -->
<script setup lang="ts">
import type { AiToolRespVO } from '@/api/ai/tool'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE } from '@/utils/constants'
import { getToolMarketPage } from '@/api/ai/tool'
import { MarketCard } from '@/views/ai/components'

import { ToolPreview } from '../components'

defineOptions({ name: 'AiToolMarket' })

const loading = ref(true)
const list = ref<AiToolRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getToolMarketPage(queryParams)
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

const previewRef = ref<InstanceType<typeof ToolPreview>>()
/** 查看详情 */
function openPreview(item: AiToolRespVO) {
  previewRef.value?.open(item)
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="Agent 自定义工具" url="https://doc.iocoder.cn/ai/tool/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="82px"
    >
      <el-form-item label="工具名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入工具名称"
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
          <MarketCard :title="item.name" :description="item.description" icon="ep:tools">
            <template #meta>
              <DictTag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="item.type" />
              <span>{{ item.code }}</span>
              <span v-if="item.version">v{{ item.version }}</span>
            </template>
            <template #actions>
              <el-button type="primary" link @click="openPreview(item)">
                <Icon icon="ep:view" class="mr-4px" /> 查看详情
              </el-button>
            </template>
          </MarketCard>
        </el-col>
      </el-row>
      <el-empty v-if="!loading && list.length === 0" description="暂无公开的工具" />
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

  <!-- 只读预览弹窗 -->
  <ToolPreview ref="previewRef" />
</template>
