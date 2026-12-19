<!-- AI 视频：用户创作页 -->
<script setup lang="ts">
import type { AiVideoRespVO } from '@/api/ai/creation/video'

import { deleteVideoMy, getVideoDetail, getVideoMyPage } from '@/api/ai/creation/video'
import { DICT_TYPE, isAiVideoRunning } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { parseId } from '@/utils'

import { setPendingSameId, takePendingSameId } from '../same'
import VideoCreatePanel from './modules/create-panel.vue'
import { VideoDetailDialog, VideoList } from '../components'

defineOptions({ name: 'AiVideo' })

const message = useMessage()
const { t } = useI18n()
const route = useRoute()
const { push, replace } = useRouter()

const POLL_INTERVAL = 5000 // 有未结束作品时的刷新间隔

const createPanelRef = ref<InstanceType<typeof VideoCreatePanel>>()
const detailRef = ref<InstanceType<typeof VideoDetailDialog>>()

// ========== 我的作品 ==========

const myLoading = ref(false)
const myList = ref<AiVideoRespVO[]>([])
const myTotal = ref(0)
const myQuery = reactive({ pageNo: 1, pageSize: 10, type: undefined as number | undefined })
const hasRunning = computed(() => myList.value.some((item) => isAiVideoRunning(item.status)))

/** 查询我的作品；silent 为 true 时不显示加载状态（轮询使用） */
async function getMyList(silent = false) {
  if (silent !== true) {
    myLoading.value = true
  }
  try {
    const data = await getVideoMyPage(myQuery)
    myList.value = data.list
    myTotal.value = data.total
  } finally {
    myLoading.value = false
  }
}

/** 提交成功：回到我的作品第一页 */
function handleSubmitted() {
  myQuery.pageNo = 1
  getMyList()
}

/** 按类型筛选：回到第一页 */
function handleSearch() {
  myQuery.pageNo = 1
  getMyList()
}

// ========== 作品操作 ==========

/** 查看视频详情 */
function handleDetail(item: AiVideoRespVO) {
  detailRef.value?.open(item.id)
}

/** 做同款：带回左侧表单 */
async function handleSame(item: AiVideoRespVO) {
  await createPanelRef.value?.applySame(item)
  message.success('已带入创作参数')
}

/**
 * 从视频市场「做同款」进入：取出交接的作品编号，查询详情后带入左侧表单（不带输入文件）
 *
 * 首次进入时 onMounted、onActivated 都会触发，交接编号取出即清空，只带入一次；
 * 地址上残留的 ?sameId= 只转为交接编号并清除，由清除后可见的工作台实例带入
 */
async function applyPendingSame() {
  const querySameId = parseId(route.query.sameId)
  if (querySameId) {
    setPendingSameId(querySameId)
    await replace({ query: { ...route.query, sameId: undefined } })
    return
  }
  const sameId = takePendingSameId()
  if (!sameId) {
    return
  }
  await handleSame(await getVideoDetail(sameId))
}

/** 删除 */
async function handleDelete(item: AiVideoRespVO) {
  try {
    await message.delConfirm('确认删除该作品？删除后不可恢复。')
  } catch {
    return
  }
  await deleteVideoMy(item.id)
  message.success(t('common.delSuccess'))
  await getMyList()
}

// ========== 轮询 ==========

let pollTimer: ReturnType<typeof setInterval> | undefined
let polling = false // 静默轮询是否进行中：上一次未返回时不再发起
/** 开始轮询：有未结束的作品时静默刷新 */
function startPolling() {
  stopPolling()
  pollTimer = setInterval(async () => {
    if (!hasRunning.value || myLoading.value || polling) {
      return
    }
    polling = true
    try {
      await getMyList(true)
    } finally {
      polling = false
    }
  }, POLL_INTERVAL)
}

/** 停止轮询 */
function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = undefined
  }
}

/** 初始化：加载我的作品；?id= 深链打开详情 */
onMounted(() => {
  getMyList()
  startPolling()
  const id = parseId(route.query.id)
  if (id) {
    detailRef.value?.open(id)
  }
  applyPendingSame()
})
onActivated(() => {
  startPolling()
  applyPendingSame()
})
onDeactivated(stopPolling)

/** 卸载 */
onBeforeUnmount(stopPolling)
</script>

<template>
  <!-- 高度占满可视区域（与 AI 图片一致）：左侧表单、右侧作品各自滚动，生成按钮与分页始终可见 -->
  <div
    class="h-[calc(100vh-var(--top-tool-height)-var(--tags-view-height)-var(--app-content-padding)-var(--app-content-padding))] flex flex-col overflow-hidden"
  >
    <DocAlert title="AI 视频生成" url="https://doc.iocoder.cn/ai/video/" />
    <div class="min-h-0 flex flex-1 gap-16px">
      <!-- 左：创作面板 -->
      <div class="h-full w-380px flex-shrink-0">
        <VideoCreatePanel ref="createPanelRef" @submitted="handleSubmitted" />
      </div>

      <!-- 右：我的作品；公开作品在独立的「视频市场」 -->
      <ContentWrap
        class="h-full min-w-0 flex-1 !mb-0"
        :body-style="{ height: '100%', display: 'flex', flexDirection: 'column' }"
      >
        <div class="flex items-center justify-between pb-14px">
          <span class="text-16px font-bold">我的作品</span>
          <div class="flex items-center gap-8px">
            <span v-if="hasRunning" class="text-12px text-[var(--el-text-color-secondary)]">
              自动刷新中
            </span>
            <el-select
              v-model="myQuery.type"
              placeholder="全部类型"
              clearable
              class="!w-130px"
              @change="handleSearch"
            >
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.AI_VIDEO_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
            <el-button @click="push({ name: 'AiVideoMarket' })">
              <Icon icon="ep:shop" class="mr-5px" /> 视频市场
            </el-button>
          </div>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto pr-4px">
          <VideoList
            :list="myList"
            :loading="myLoading"
            @detail="handleDetail"
            @same="handleSame"
            @delete="handleDelete"
          />
        </div>
        <!-- 分页：固定在作品区右下角，不随列表滚动 -->
        <div class="flex flex-shrink-0 justify-end">
          <Pagination
            :total="myTotal"
            v-model:page="myQuery.pageNo"
            v-model:limit="myQuery.pageSize"
            @pagination="getMyList()"
          />
        </div>
      </ContentWrap>

      <!-- 详情 -->
      <VideoDetailDialog ref="detailRef" @same="handleSame" />
    </div>
  </div>
</template>
