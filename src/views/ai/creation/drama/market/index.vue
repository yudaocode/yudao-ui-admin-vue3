<!-- AI 短剧：短剧市场，展示管理员公开的成片；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script setup lang="ts">
import type { AiDramaPublicRespVO } from '@/api/ai/creation/drama/project'
import type { FormInstance } from 'element-plus'

import { getDramaProjectMarketPage } from '@/api/ai/creation/drama/project'
import { formatSeconds } from '@/utils/date'
import { DRAMA_ASPECT_RATIOS, DRAMA_DURATION_TYPES } from '@/views/ai/utils'

import DramaProjectPublicDetail from './modules/detail.vue'

defineOptions({ name: 'AiDramaMarket' })

const loading = ref(true)
const list = ref<AiDramaPublicRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  keyword: undefined as string | undefined,
  aspectRatio: undefined as string | undefined,
  durationType: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof DramaProjectPublicDetail>>()

/** 查询列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDramaProjectMarketPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索：回到第一页 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置按钮操作 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 短剧制作" url="https://doc.iocoder.cn/ai/drama/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="关键词" prop="keyword">
        <el-input
          v-model="queryParams.keyword"
          placeholder="请输入名称、画风"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="画幅" prop="aspectRatio">
        <el-select
          v-model="queryParams.aspectRatio"
          placeholder="请选择画幅"
          clearable
          class="!w-240px"
        >
          <el-option v-for="item in DRAMA_ASPECT_RATIOS" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="时长" prop="durationType">
        <el-select
          v-model="queryParams.durationType"
          placeholder="请选择时长"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="item in DRAMA_DURATION_TYPES"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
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
    <div v-loading="loading" class="min-h-200px">
      <el-empty v-if="!loading && list.length === 0" description="暂无公开的短剧" />
      <div class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-16px">
        <el-card
          v-for="item in list"
          :key="item.id"
          shadow="hover"
          :body-style="{ padding: '0' }"
          class="cursor-pointer"
          @click="detailRef?.open(item.id)"
        >
          <div class="relative aspect-[3/4] overflow-hidden bg-black">
            <video
              :src="item.composeFileUrl"
              preload="metadata"
              muted
              class="h-full w-full object-contain"
            ></video>
            <span
              class="absolute bottom-6px right-6px rounded-4px bg-black/60 px-6px text-12px text-white"
            >
              {{ formatSeconds(item.composeDuration) }}
            </span>
          </div>
          <div class="p-10px">
            <div class="truncate font-500" :title="item.name">{{ item.name }}</div>
            <div
              class="mt-4px flex justify-between text-12px text-[var(--el-text-color-secondary)]"
            >
              <span class="truncate">{{ item.userNickname }}</span>
              <span v-if="item.aspectRatio">{{ item.aspectRatio }}</span>
            </div>
          </div>
        </el-card>
      </div>
    </div>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 详情 -->
  <DramaProjectPublicDetail ref="detailRef" />
</template>
