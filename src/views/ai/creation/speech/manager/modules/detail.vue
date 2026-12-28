<!-- AI 语音生成管理：详情弹窗；只查看，不提供再次生成 -->
<script setup lang="ts">
import type { AiSpeechRespVO } from '@/api/ai/creation/speech'

import { getSpeech } from '@/api/ai/creation/speech'
import { DICT_TYPE, AiSpeechStatusEnum, AiSpeechStatusLabels } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatFileSize } from '@/utils/file'
import {
  formatSpeechSpeed,
  getSpeechFormatLabel,
  getSpeechVoiceLabel,
  canPlaySpeech,
  downloadSpeech
} from '@/views/ai/utils'

defineOptions({ name: 'AiSpeechDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<Partial<AiSpeechRespVO>>({})
const audioRef = ref<HTMLAudioElement>()
const playing = ref(false)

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
  <Dialog v-model="dialogVisible" title="语音详情" width="800px" @closed="stopPlay">
    <ElDescriptions v-loading="loading" :column="2" :label-width="120" border>
      <ElDescriptionsItem label="编号">{{ detailData.id }}</ElDescriptionsItem>
      <ElDescriptionsItem label="用户">{{ detailData.userNickname }}</ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        {{ detailData.status !== undefined ? AiSpeechStatusLabels[detailData.status] : '' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="平台">
        <DictTag
          v-if="detailData.platform"
          :type="DICT_TYPE.AI_PLATFORM"
          :value="detailData.platform"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模型">{{ detailData.model }}</ElDescriptionsItem>
      <ElDescriptionsItem label="音色">
        {{ detailData.platform ? getSpeechVoiceLabel(detailData as AiSpeechRespVO) : '' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="格式">
        {{ getSpeechFormatLabel(detailData.format) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="语速">
        {{ formatSpeechSpeed(detailData.speed) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="音频大小">
        {{ formatFileSize(detailData.audioSize) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="完成时间">
        {{ formatDateTime(detailData.finishTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="detailData.status === AiSpeechStatusEnum.FAIL"
        label="失败原因"
        :span="2"
      >
        <span class="text-[var(--el-color-danger)]">{{ detailData.errorMessage }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="朗读文本" :span="2">
        <div
          v-if="detailData.inputText"
          class="max-h-200px overflow-y-auto whitespace-pre-wrap leading-20px"
        >
          {{ detailData.inputText }}
        </div>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="音频" :span="2">
        <div v-if="canPlaySpeech(detailData as AiSpeechRespVO)" class="flex items-center gap-12px">
          <ElButton type="primary" size="small" @click="togglePlay">
            <Icon :icon="playing ? 'ep:video-pause' : 'ep:video-play'" class="mr-4px" />
            {{ playing ? '暂停' : '播放' }}
          </ElButton>
          <ElLink type="primary" @click="downloadSpeech(detailData as AiSpeechRespVO)">下载</ElLink>
        </div>
      </ElDescriptionsItem>
    </ElDescriptions>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
    <audio ref="audioRef" class="hidden" @play="playing = true" @pause="playing = false"></audio>
  </Dialog>
</template>
