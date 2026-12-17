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
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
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
              <dict-tag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="item.type" />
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 只读预览弹窗 -->
  <ToolPreview ref="previewRef" />
</template>

<script setup lang="ts">
import { DICT_TYPE } from '@/utils/dict'
import { getToolMarketPage } from '@/api/ai1/tool'
import type { AiToolRespVO } from '@/api/ai1/tool'
import ToolPreview from '../components/ToolPreview.vue'
import { MarketCard } from '@/views/ai1/components/market-card'

/** AI 工具市场 */
defineOptions({ name: 'AiToolMarket' })

const loading = ref(true) // 列表的加载中
const list = ref<AiToolRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getToolMarketPage(queryParams)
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

/** 查看详情 */
const previewRef = ref()
const openPreview = (item: AiToolRespVO) => {
  previewRef.value.open(item)
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
