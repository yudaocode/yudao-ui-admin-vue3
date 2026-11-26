<!-- AI 绘图：图片市场，独立隐藏路由；经浏览器后退或侧边菜单返回 -->
<template>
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 详情 -->
  <ImageDetail ref="detailRef" />
</template>

<script setup lang="ts">
import { ImageApi, ImageVO } from '@/api/ai/creation/image'
import ImageCard from '../index/components/ImageCard.vue'
import ImageDetail from '../index/components/ImageDetail.vue'

/** AI 绘图：图片市场，展示管理员公开的作品 */
defineOptions({ name: 'AiImageMarket' })

const loading = ref(true) // 列表的加载中
const list = ref<ImageVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({ pageNo: 1, pageSize: 10 })

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await ImageApi.getImageMarketPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 详情 */
const detailRef = ref<InstanceType<typeof ImageDetail>>()
const handleDetail = (image: ImageVO) => {
  detailRef.value?.open(image.id, 'public')
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
