<!-- AI 视频：视频市场，独立隐藏路由；经浏览器后退或侧边菜单返回 -->
<template>
  <ContentWrap>
    <div class="mb-14px flex items-center justify-end gap-8px">
      <el-select
        v-model="queryParams.type"
        placeholder="全部类型"
        clearable
        class="!w-130px"
        @change="handleQuery"
      >
        <el-option
          v-for="dict in getIntDictOptions(DICT_TYPE.AI_VIDEO_TYPE)"
          :key="dict.value"
          :label="dict.label"
          :value="dict.value"
        />
      </el-select>
      <el-input
        v-model="queryParams.prompt"
        placeholder="搜索提示词"
        clearable
        class="!w-200px"
        @keyup.enter="handleQuery"
        @clear="handleQuery"
      >
        <template #prefix><Icon icon="ep:search" /></template>
      </el-input>
    </div>
    <VideoList square :list="list" :loading="loading" @detail="openDetail" @same="handleSame" />
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 详情 -->
  <VideoDetailDialog ref="detailRef" @same="handleSame" />
</template>

<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { VideoApi, VideoVO } from '@/api/ai/creation/video'
import VideoList from '../index/components/VideoList.vue'
import VideoDetailDialog from '../components/VideoDetailDialog.vue'
import { setPendingSameId } from '../same'

/** AI 视频：视频市场，展示管理员公开的作品 */
defineOptions({ name: 'AiVideoMarket' })

const { push } = useRouter() // 路由

const loading = ref(false) // 列表的加载中
const list = ref<VideoVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  type: undefined as number | undefined,
  prompt: undefined as string | undefined
})
const detailRef = ref() // 详情弹窗

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await VideoApi.getVideoMarketPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索：回到第一页 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 详情 */
const openDetail = (item: VideoVO) => {
  detailRef.value?.open(item.id)
}

/** 做同款：记下作品编号后回到视频创作页，由创作页带入左侧表单 */
const handleSame = (item: VideoVO) => {
  setPendingSameId(item.id)
  push('/ai/creation/video')
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
