<!-- AI 视频：视频市场，独立隐藏路由；经浏览器后退或侧边菜单返回 -->
<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="提示词" prop="prompt">
        <el-input
          v-model="queryParams.prompt"
          placeholder="请输入提示词"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="类型" prop="type">
        <el-select v-model="queryParams.type" placeholder="请选择类型" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_VIDEO_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <VideoList square :list="list" :loading="loading" @detail="openDetail" @same="handleSame" />
    <!-- 分页 -->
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
import type { AiVideoRespVO } from '@/api/ai1/creation/video'
import { getVideoMarketPage } from '@/api/ai1/creation/video'
import { VideoDetailDialog, VideoList } from '../components'
import { setPendingSameId } from '../same'

/** AI 视频：视频市场，展示管理员公开的作品 */
defineOptions({ name: 'AiVideoMarket' })

const { push } = useRouter() // 路由

const loading = ref(true) // 列表的加载中
const list = ref<AiVideoRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  type: undefined as number | undefined,
  prompt: undefined as string | undefined
})
const queryFormRef = ref() // 搜索的表单
const detailRef = ref() // 详情弹窗

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getVideoMarketPage(queryParams)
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

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 详情 */
const openDetail = (item: AiVideoRespVO) => {
  detailRef.value?.open(item.id)
}

/** 做同款：记下作品编号后回到视频创作页，由创作页带入左侧表单 */
const handleSame = (item: AiVideoRespVO) => {
  setPendingSameId(item.id)
  push('/ai1/creation/video')
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
