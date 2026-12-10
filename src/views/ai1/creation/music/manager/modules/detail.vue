<!-- AI 音乐生成管理：详情弹窗 -->
<script setup lang="ts">
import type { AiMusicRespVO } from '@/api/ai1/creation/music'

import { getMusic } from '@/api/ai1/creation/music'
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import { AiMusicStatusEnum, isAiMusicRunning } from '@/views/ai1/utils/constants'
import { formatMusicDuration } from '@/views/ai1/utils/format'

defineOptions({ name: 'AiMusicDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<Partial<AiMusicRespVO>>({})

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
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

const audioRef = ref<HTMLAudioElement>()
const playing = ref(false)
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
function stopPlay() {
  audioRef.value?.pause()
}
</script>

<template>
  <Dialog v-model="dialogVisible" title="音乐详情" width="800px" @closed="stopPlay">
    <el-descriptions v-loading="loading" :column="2" :label-width="120" border>
      <el-descriptions-item label="编号">{{ detailData.id }}</el-descriptions-item>
      <el-descriptions-item label="用户">{{ detailData.userNickname || '-' }}</el-descriptions-item>
      <el-descriptions-item label="音乐状态">
        <DictTag
          v-if="detailData.status !== undefined"
          :type="DICT_TYPE.AI_MUSIC_STATUS"
          :value="detailData.status"
        />
        <span v-else>-</span>
        <span
          v-if="isAiMusicRunning(detailData.status)"
          class="ml-8px text-[var(--el-text-color-secondary)]"
        >
          {{ detailData.progress || 0 }}%
        </span>
      </el-descriptions-item>
      <el-descriptions-item label="生成模式">
        <DictTag
          v-if="detailData.generateMode !== undefined"
          :type="DICT_TYPE.AI_GENERATE_MODE"
          :value="detailData.generateMode"
        />
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="模型">{{ detailData.model || '-' }}</el-descriptions-item>
      <el-descriptions-item label="模型供应商">
        {{ detailData.providerName || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="任务编号">{{ detailData.taskId || '-' }}</el-descriptions-item>
      <el-descriptions-item label="歌曲编号(clip)">
        {{ detailData.clipId || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="时长">
        {{ formatMusicDuration(detailData.duration) }}
      </el-descriptions-item>
      <el-descriptions-item label="播放次数">{{ detailData.playCount ?? 0 }}</el-descriptions-item>
      <el-descriptions-item label="是否公开">
        {{ detailData.publicStatus ? '是' : '否' }}
      </el-descriptions-item>
      <el-descriptions-item label="来源作品">
        <template v-if="detailData.refMusicId">
          {{ detailData.refMusicId }}
          <span v-if="detailData.extendSeconds !== undefined && detailData.extendSeconds !== null">
            （从 {{ formatMusicDuration(detailData.extendSeconds) }} 续写）
          </span>
        </template>
        <template v-else>-</template>
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ formatDate(detailData.createTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="完成时间">
        {{ detailData.finishTime ? formatDate(detailData.finishTime) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item
        v-if="detailData.status === AiMusicStatusEnum.FAIL"
        label="失败原因"
        :span="2"
      >
        <span class="text-[var(--el-color-danger)]">{{ detailData.errorMessage || '-' }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="封面" :span="2">
        <el-image
          v-if="detailData.coverUrl"
          :src="detailData.coverUrl"
          :preview-src-list="[detailData.coverUrl]"
          preview-teleported
          fit="cover"
          class="h-80px w-80px rounded-4px"
        />
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="描述 / 风格" :span="2">
        <div v-if="detailData.prompt">{{ detailData.prompt }}</div>
        <div v-if="detailData.tags">{{ detailData.tags }}</div>
        <span v-if="!detailData.prompt && !detailData.tags">-</span>
      </el-descriptions-item>
      <el-descriptions-item label="歌词" :span="2">
        <div
          v-if="detailData.lyric"
          class="max-h-200px overflow-y-auto whitespace-pre-wrap leading-20px"
        >
          {{ detailData.lyric }}
        </div>
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="音频" :span="2">
        <div
          v-if="detailData.audioUrl && detailData.status === AiMusicStatusEnum.SUCCESS"
          class="flex items-center gap-12px"
        >
          <el-button type="primary" size="small" @click="togglePlay">
            <Icon :icon="playing ? 'ep:video-pause' : 'ep:video-play'" class="mr-4px" />
            {{ playing ? '暂停' : '播放' }}
          </el-button>
          <el-link type="primary" :href="detailData.audioUrl" download target="_blank"
            >下载</el-link
          >
          <span class="text-[var(--el-text-color-secondary)]">
            {{ formatMusicDuration(detailData.duration) }}
          </span>
        </div>
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="视频" :span="2">
        <template v-if="detailData.videoUrl">
          <el-link type="primary" :href="detailData.videoUrl" target="_blank">在线查看</el-link>
          <el-link
            type="primary"
            :href="detailData.videoUrl"
            download
            target="_blank"
            class="ml-12px"
          >
            下载视频
          </el-link>
        </template>
        <span v-else>-</span>
      </el-descriptions-item>
    </el-descriptions>
    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
    <audio ref="audioRef" class="hidden" @play="playing = true" @pause="playing = false"></audio>
  </Dialog>
</template>
