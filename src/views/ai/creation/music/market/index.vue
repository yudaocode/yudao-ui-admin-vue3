<!-- AI 音乐：音乐市场，展示管理员公开的作品；独立隐藏路由，经浏览器后退或侧边菜单返回 -->
<script setup lang="ts">
import type { AiMusicRespVO } from '@/api/ai/creation/music'
import type { FormInstance } from 'element-plus'

import { getMusicMarketPage } from '@/api/ai/creation/music'
import { parseId } from '@/utils'

import { MusicDetailDrawer, MusicList, MusicPlayer } from '../components'

defineOptions({ name: 'AiMusicMarket' })

const route = useRoute()
const playerRef = ref<InstanceType<typeof MusicPlayer>>()
const detailRef = ref<InstanceType<typeof MusicDetailDrawer>>()
const playerState = ref<{ id?: number; playing: boolean }>({ playing: false })

const loading = ref(false)
const list = ref<AiMusicRespVO[]>([])
const total = ref(0)
const queryParams = reactive({ pageNo: 1, pageSize: 10, title: undefined as string | undefined })
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMusicMarketPage(queryParams)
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

/** 播放：播放列表为当前页中已完成的作品 */
function handlePlay(item: AiMusicRespVO) {
  playerRef.value?.play(
    item,
    list.value.filter((music) => music.status === item.status)
  )
}

/** 详情 */
function handleDetail(item: AiMusicRespVO) {
  detailRef.value?.open(item.id)
}

/** 初始化：加载公开作品；复制的分享链接 ?id= 打开对应作品详情（私有或不存在时由后端提示，不打开） */
onMounted(() => {
  handleRefresh()
  const id = parseId(route.query.id)
  if (id) {
    detailRef.value?.open(id)
  }
})
</script>

<template>
  <div class="h-full flex flex-col overflow-hidden">
    <DocAlert title="AI 音乐生成" url="https://doc.iocoder.cn/ai/music/" />
    <ContentWrap class="flex-shrink-0">
      <!-- 搜索工作栏 -->
      <el-form
        class="-mb-15px"
        :model="queryParams"
        ref="queryFormRef"
        :inline="true"
        label-width="68px"
      >
        <el-form-item label="名称" prop="title">
          <el-input
            v-model="queryParams.title"
            placeholder="请输入名称"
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

    <!-- 列表：在卡片内滚动，底部播放器常驻 -->
    <ContentWrap
      class="min-h-0 flex-1"
      :body-style="{ height: '100%', display: 'flex', flexDirection: 'column' }"
    >
      <div class="min-h-0 flex-1 overflow-y-auto pr-4px">
        <MusicList
          square
          :list="list"
          :loading="loading"
          :current-id="playerState.id"
          :playing="playerState.playing"
          @play="handlePlay"
          @detail="handleDetail"
        />
      </div>
      <!-- 分页：不随列表滚动 -->
      <div class="flex flex-shrink-0 justify-end">
        <Pagination
          :total="total"
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          @pagination="handleRefresh"
        />
      </div>
    </ContentWrap>

    <!-- 底：播放器 -->
    <MusicPlayer ref="playerRef" @change="(state) => (playerState = state)" />

    <!-- 详情 -->
    <MusicDetailDrawer ref="detailRef" @play="handlePlay" />
  </div>
</template>
