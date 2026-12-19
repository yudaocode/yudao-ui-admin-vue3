<!-- 技能市场页 -->
<script setup lang="ts">
import type { AiSkillRespVO } from '@/api/ai/skill'
import type { FormInstance } from 'element-plus'

import { getSkillMarketPage } from '@/api/ai/skill'
import { MarketCard } from '@/views/ai/components'

defineOptions({ name: 'AiSkillMarket' })

const loading = ref(true)
const list = ref<AiSkillRespVO[]>([])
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
    const data = await getSkillMarketPage(queryParams)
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

const { push } = useRouter()
/** 只读查看技能文件 */
function handleView(item: AiSkillRespVO) {
  push({
    name: 'AiSkillFile',
    params: { skillId: item.id },
    query: { from: 'market', readonly: 'true' }
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="Skills 技能" url="https://doc.iocoder.cn/ai/skill/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="技能名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入技能名称"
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
          <MarketCard :title="item.name" :description="item.description" icon="ep:magic-stick">
            <template #meta>
              <el-tag size="small" type="info">v{{ item.version }}</el-tag>
              <span class="flex items-center gap-2px">
                <Icon icon="ep:document" :size="12" /> {{ item.fileCount ?? 0 }} 个文件
              </span>
            </template>
            <template #actions>
              <el-button type="primary" link @click="handleView(item)">
                <Icon icon="ep:view" class="mr-4px" /> 查看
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
</template>
