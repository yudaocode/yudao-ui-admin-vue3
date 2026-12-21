<!-- AI 音乐生成管理：详情弹窗 -->
<script setup lang="ts">
import type { AiMusicRespVO } from '@/api/ai/creation/music'

import { getMusic } from '@/api/ai/creation/music'
import { DICT_TYPE, AiMusicStatusEnum, isAiMusicRunning } from '@/utils/constants'
import { formatDateTime, formatSeconds } from '@/utils/date'

defineOptions({ name: 'AiMusicDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<Partial<AiMusicRespVO>>({})
const audioRef = ref<HTMLAudioElement>()
const playing = ref(false)

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = {}
  loading.value = true
  try {
    const data = await getMusic(id)
    // 打开期间被删除时，后端返回空
    if (!data) {
      message.warning('音乐不存在或已删除')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } finally {
    loading.value = false
  }
}

/** 播放 / 暂停 */
function togglePlay() {
  const audio = audioRef.value
  if (!audio || !detailData.value.audioUrl) {
    return
  }
  if (playing.value) {
    audio.pause()
    return
  }
  if (audio.src !== detailData.value.audioUrl) {
    audio.src = detailData.value.audioUrl
  }
  audio.play().catch(() => message.error('音频加载失败'))
}

/** 停止播放 */
function stopPlay() {
  audioRef.value?.pause()
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="音乐详情" width="800px" @closed="stopPlay">
    <ElDescriptions v-loading="loading" :column="2" :label-width="120" border>
      <ElDescriptionsItem label="编号">{{ detailData.id }}</ElDescriptionsItem>
      <ElDescriptionsItem label="用户">{{ detailData.userNickname }}</ElDescriptionsItem>
      <ElDescriptionsItem label="音乐状态">
        <DictTag
          v-if="detailData.status !== undefined"
          :type="DICT_TYPE.AI_MUSIC_STATUS"
          :value="detailData.status"
        />
        <span
          v-if="isAiMusicRunning(detailData.status)"
          class="ml-8px text-[var(--el-text-color-secondary)]"
        >
          {{ detailData.progress || 0 }}%
        </span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="生成模式">
        <DictTag
          v-if="detailData.generateMode !== undefined"
          :type="DICT_TYPE.AI_GENERATE_MODE"
          :value="detailData.generateMode"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模型">{{ detailData.model }}</ElDescriptionsItem>
      <ElDescriptionsItem label="模型供应商">{{ detailData.providerName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="任务编号">{{ detailData.taskId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="歌曲编号(clip)">{{ detailData.clipId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="时长">
        {{ formatSeconds(detailData.duration) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="播放次数">{{ detailData.playCount ?? 0 }}</ElDescriptionsItem>
      <ElDescriptionsItem label="是否公开">
        {{ detailData.publicStatus ? '是' : '否' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="来源作品">
        <template v-if="detailData.refMusicId">
          {{ detailData.refMusicId }}
          <span v-if="detailData.extendSeconds !== undefined && detailData.extendSeconds !== null">
            （从 {{ formatSeconds(detailData.extendSeconds) }} 续写）
          </span>
        </template>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="完成时间">
        {{ formatDateTime(detailData.finishTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="detailData.status === AiMusicStatusEnum.FAIL"
        label="失败原因"
        :span="2"
      >
        <span class="text-[var(--el-color-danger)]">{{ detailData.errorMessage }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="封面" :span="2">
        <ElImage
          v-if="detailData.coverUrl"
          :src="detailData.coverUrl"
          :preview-src-list="[detailData.coverUrl]"
          preview-teleported
          fit="cover"
          class="h-80px w-80px rounded-4px"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="描述 / 风格" :span="2">
        <div v-if="detailData.prompt">{{ detailData.prompt }}</div>
        <div v-if="detailData.tags">{{ detailData.tags }}</div>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="歌词" :span="2">
        <div
          v-if="detailData.lyric"
          class="max-h-200px overflow-y-auto whitespace-pre-wrap leading-20px"
        >
          {{ detailData.lyric }}
        </div>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="音频" :span="2">
        <div
          v-if="detailData.audioUrl && detailData.status === AiMusicStatusEnum.SUCCESS"
          class="flex items-center gap-12px"
        >
          <ElButton type="primary" size="small" @click="togglePlay">
            <Icon :icon="playing ? 'ep:video-pause' : 'ep:video-play'" class="mr-4px" />
            {{ playing ? '暂停' : '播放' }}
          </ElButton>
          <ElLink type="primary" :href="detailData.audioUrl" download target="_blank">下载</ElLink>
          <span class="text-[var(--el-text-color-secondary)]">
            {{ formatSeconds(detailData.duration) }}
          </span>
        </div>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="视频" :span="2">
        <template v-if="detailData.videoUrl">
          <ElLink type="primary" :href="detailData.videoUrl" target="_blank">在线查看</ElLink>
          <ElLink
            type="primary"
            :href="detailData.videoUrl"
            download
            target="_blank"
            class="ml-12px"
          >
            下载视频
          </ElLink>
        </template>
      </ElDescriptionsItem>
    </ElDescriptions>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
    <audio ref="audioRef" class="hidden" @play="playing = true" @pause="playing = false"></audio>
  </Dialog>
</template>
