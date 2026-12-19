<!-- AI 音乐：用户创作页 -->
<script setup lang="ts">
import type { AiMusicRespVO } from '@/api/ai/creation/music'

import { concatMusic, deleteMusicMy, getMusicMyPage } from '@/api/ai/creation/music'
import { isAiMusicRunning } from '@/utils/constants'
import { parseId } from '@/utils'
import { getMusicTitle } from '@/views/ai/utils'

import MusicCreatePanel from './modules/create-panel.vue'
import { MusicDetailDrawer, MusicList, MusicPlayer } from '../components'
import MusicEditDialog from './modules/edit-form.vue'

defineOptions({ name: 'AiMusic' })

const message = useMessage()
const { t } = useI18n()
const route = useRoute()
const { push } = useRouter()

const POLL_INTERVAL = 5000 // 有未结束作品时的刷新间隔

const createPanelRef = ref<InstanceType<typeof MusicCreatePanel>>()
const playerRef = ref<InstanceType<typeof MusicPlayer>>()
const detailRef = ref<InstanceType<typeof MusicDetailDrawer>>()
const editRef = ref<InstanceType<typeof MusicEditDialog>>()
const playerState = ref<{ id?: number; playing: boolean }>({ playing: false })

// ========== 我的作品 ==========

const myLoading = ref(false)
const myList = ref<AiMusicRespVO[]>([])
const myTotal = ref(0)
const myQuery = reactive({ pageNo: 1, pageSize: 10 })
const hasRunning = computed(() => myList.value.some((item) => isAiMusicRunning(item.status)))

/** 查询我的作品；silent 为 true 时不显示加载状态（轮询使用） */
async function getMyList(silent = false) {
  if (silent !== true) {
    myLoading.value = true
  }
  try {
    const data = await getMusicMyPage(myQuery)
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

// ========== 作品操作 ==========

/** 播放：播放列表为当前列表中已完成的作品 */
function handlePlay(item: AiMusicRespVO) {
  playerRef.value?.play(
    item,
    myList.value.filter((music) => music.status === item.status)
  )
}

/** 详情 */
function handleDetail(item: AiMusicRespVO) {
  detailRef.value?.open(item.id)
}

/** 续写：带入左侧面板 */
function handleExtend(item: AiMusicRespVO) {
  createPanelRef.value?.setExtendSource(item)
}

/** 合并为完整歌曲 */
async function handleConcat(item: AiMusicRespVO) {
  try {
    await message.confirm(
      `确认将续写作品《${getMusicTitle(item.title)}》与原曲合并为完整歌曲？` +
        '合并需中转支持 /suno/submit/concat 扩展路径（官方 SunoAPI 插件不支持）。'
    )
  } catch {
    return
  }
  await concatMusic(item.id)
  message.success('合并任务已提交')
  handleSubmitted()
}

/** 编辑名称与封面 */
function openEdit(item: AiMusicRespVO) {
  editRef.value?.open(item)
}

/** 删除 */
async function handleDelete(item: AiMusicRespVO) {
  try {
    const title = getMusicTitle(item.title)
    await message.delConfirm(`确认删除作品《${title}》？删除后不可恢复。`)
  } catch {
    return
  }
  await deleteMusicMy(item.id)
  message.success(t('common.delSuccess'))
  if (playerState.value.id === item.id) {
    playerRef.value?.close()
  }
  await getMyList()
}

// ========== 轮询 ==========

let pollTimer: ReturnType<typeof setInterval> | undefined
let polling = false // 静默轮询是否进行中：上一次未返回时不再发起，避免慢响应时轮询互相作废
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
})
onActivated(startPolling)
onDeactivated(stopPolling)

/** 卸载 */
onBeforeUnmount(stopPolling)
</script>

<template>
  <div class="h-full flex flex-col overflow-hidden">
    <DocAlert title="AI 音乐生成" url="https://doc.iocoder.cn/ai/music/" />
    <div class="min-h-0 flex flex-1 gap-16px">
      <!-- 左：创作面板 -->
      <div class="h-full w-360px flex-shrink-0">
        <MusicCreatePanel ref="createPanelRef" @submitted="handleSubmitted" />
      </div>

      <!-- 右：我的作品；公开作品在独立的「音乐市场」 -->
      <ContentWrap
        class="h-full min-w-0 flex-1"
        :body-style="{ height: '100%', display: 'flex', flexDirection: 'column' }"
      >
        <div class="flex items-center justify-between pb-14px">
          <span class="text-16px font-bold">我的作品</span>
          <div class="flex items-center gap-8px">
            <span v-if="hasRunning" class="text-12px text-[var(--el-text-color-secondary)]">
              自动刷新中
            </span>
            <el-button @click="push({ name: 'AiMusicMarket' })">
              <Icon icon="ep:shop" class="mr-5px" /> 音乐市场
            </el-button>
          </div>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto pr-4px">
          <MusicList
            :list="myList"
            :loading="myLoading"
            :current-id="playerState.id"
            :playing="playerState.playing"
            @play="handlePlay"
            @detail="handleDetail"
            @extend="handleExtend"
            @concat="handleConcat"
            @edit="openEdit"
            @delete="handleDelete"
          />
        </div>
        <!-- 分页：纵向 flex 中 float-right 不生效，用 ml-auto 靠右 -->
        <Pagination
          class="ml-auto"
          :total="myTotal"
          v-model:page="myQuery.pageNo"
          v-model:limit="myQuery.pageSize"
          @pagination="getMyList()"
        />
      </ContentWrap>
    </div>

    <!-- 底：播放器 -->
    <MusicPlayer ref="playerRef" @change="(state) => (playerState = state)" />

    <!-- 详情、编辑 -->
    <MusicDetailDrawer ref="detailRef" @play="handlePlay" />
    <MusicEditDialog ref="editRef" @success="getMyList" />
  </div>
</template>
