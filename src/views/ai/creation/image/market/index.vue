<!-- AI 绘图：图片市场，展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script setup lang="ts">
import type { AiImageRespVO } from '@/api/ai/creation/image'

import { getImageMarketPage } from '@/api/ai/creation/image'

import { ImageCard, ImageDetail } from '../components'

defineOptions({ name: 'AiImageMarket' })

const loading = ref(true)
const list = ref<AiImageRespVO[]>([])
const total = ref(0)
const queryParams = reactive({ pageNo: 1, pageSize: 10 })

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getImageMarketPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

const detailRef = ref<InstanceType<typeof ImageDetail>>()
/** 详情 */
function handleDetail(image: AiImageRespVO) {
  detailRef.value?.open(image.id, 'public')
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 图片生成" url="https://doc.iocoder.cn/ai/image/" />
  <ContentWrap>
    <div v-loading="loading" class="min-h-200px">
      <el-empty v-if="!loading && list.length === 0" description="暂无公开作品" />
      <div class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-16px">
        <ImageCard
          v-for="item in list"
          :key="item.id"
          :image="item"
          scope="public"
          @detail="handleDetail"
        />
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
  <ImageDetail ref="detailRef" />
</template>
