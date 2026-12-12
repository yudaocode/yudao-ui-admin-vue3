<!-- AI 语音生成管理：详情弹窗；只查看，不提供再次生成 -->
<script setup lang="ts">
import type { AiSpeechRespVO } from '@/api/ai1/creation/speech'

import { getSpeech } from '@/api/ai1/creation/speech'
import { DICT_TYPE, AiSpeechStatusEnum, AiSpeechStatusLabels } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import {
  formatSpeechSize,
  formatSpeechSpeed,
  getSpeechFormatLabel,
  getSpeechVoiceLabel
} from '@/views/ai1/utils/format'
import { canPlaySpeech, downloadSpeech } from '@/views/ai1/utils/speech'

defineOptions({ name: 'AiSpeechDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<Partial<AiSpeechRespVO>>({})

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = {}
  loading.value = true
  try {
    const data = await getSpeech(id)
    // 打开期间被删除时，后端返回空
    if (!data) {
      message.warning('语音不存在或已删除')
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
  <Dialog v-model="dialogVisible" title="语音详情" width="800px" @closed="stopPlay">
    <el-descriptions v-loading="loading" :column="2" :label-width="120" border>
      <el-descriptions-item label="编号">{{ detailData.id }}</el-descriptions-item>
      <el-descriptions-item label="用户">{{ detailData.userNickname || '-' }}</el-descriptions-item>
      <el-descriptions-item label="状态">
        {{ detailData.status !== undefined ? AiSpeechStatusLabels[detailData.status] || '-' : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="平台">
        <DictTag
          v-if="detailData.platform"
          :type="DICT_TYPE.AI_PLATFORM"
          :value="detailData.platform"
        />
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="模型">{{ detailData.model || '-' }}</el-descriptions-item>
      <el-descriptions-item label="音色">
        {{ detailData.platform ? getSpeechVoiceLabel(detailData as AiSpeechRespVO) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="格式">{{
        getSpeechFormatLabel(detailData.format)
      }}</el-descriptions-item>
      <el-descriptions-item label="语速">{{
        formatSpeechSpeed(detailData.speed)
      }}</el-descriptions-item>
      <el-descriptions-item label="音频大小">
        {{ formatSpeechSize(detailData.audioSize) }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ detailData.createTime ? formatDateTime(detailData.createTime) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="完成时间">
        {{ detailData.finishTime ? formatDateTime(detailData.finishTime) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item
        v-if="detailData.status === AiSpeechStatusEnum.FAIL"
        label="失败原因"
        :span="2"
      >
        <span class="text-[var(--el-color-danger)]">{{ detailData.errorMessage || '-' }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="朗读文本" :span="2">
        <div
          v-if="detailData.inputText"
          class="max-h-200px overflow-y-auto whitespace-pre-wrap leading-20px"
        >
          {{ detailData.inputText }}
        </div>
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="音频" :span="2">
        <div v-if="canPlaySpeech(detailData as AiSpeechRespVO)" class="flex items-center gap-12px">
          <el-button type="primary" size="small" @click="togglePlay">
            <Icon :icon="playing ? 'ep:video-pause' : 'ep:video-play'" class="mr-4px" />
            {{ playing ? '暂停' : '播放' }}
          </el-button>
          <el-link type="primary" @click="downloadSpeech(detailData as AiSpeechRespVO)"
            >下载</el-link
          >
        </div>
        <span v-else>-</span>
      </el-descriptions-item>
    </el-descriptions>
    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
    <audio ref="audioRef" class="hidden" @play="playing = true" @pause="playing = false"></audio>
  </Dialog>
</template>
