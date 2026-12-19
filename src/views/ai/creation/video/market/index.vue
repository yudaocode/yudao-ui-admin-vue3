<!-- AI 视频：视频市场，展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script setup lang="ts">
import type { AiVideoRespVO } from '@/api/ai/creation/video'
import type { FormInstance } from 'element-plus'

import { getVideoMarketPage } from '@/api/ai/creation/video'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import { VideoDetailDialog, VideoList } from '../components'
import { setPendingSameId } from '../same'

defineOptions({ name: 'AiVideoMarket' })

const { push } = useRouter()

const loading = ref(true)
const list = ref<AiVideoRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  type: undefined as number | undefined,
  prompt: undefined as string | undefined
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof VideoDetailDialog>>()

/** 刷新列表 */
async function handleRefresh() {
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
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 详情 */
function handleDetail(item: AiVideoRespVO) {
  detailRef.value?.open(item.id)
}

/** 做同款：记下作品编号后回到视频创作页，由创作页带入左侧表单 */
function handleSame(item: AiVideoRespVO) {
  setPendingSameId(item.id)
  push('/ai/creation/video')
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 视频生成" url="https://doc.iocoder.cn/ai/video/" />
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
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <VideoList square :list="list" :loading="loading" @detail="handleDetail" @same="handleSame" />
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 详情 -->
  <VideoDetailDialog ref="detailRef" @same="handleSame" />
</template>
