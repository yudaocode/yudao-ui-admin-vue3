<!-- AI 语音：详情抽屉 -->
<script setup lang="ts">
import type { AiSpeechRespVO } from '@/api/ai1/creation/speech'

import { useClipboard } from '@vueuse/core'

import { getSpeechMy } from '@/api/ai1/creation/speech'
import { DICT_TYPE, AiSpeechStatusEnum, AiSpeechStatusLabels } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { formatDateTime } from '@/utils/date'
import {
  formatSpeechSize,
  formatSpeechSpeed,
  getSpeechFormatLabel,
  getSpeechVoiceLabel
} from '@/views/ai1/utils/format'
import { canPlaySpeech, downloadSpeech } from '@/views/ai1/utils/speech'

defineOptions({ name: 'AiSpeechDetailDrawer' })

const emit = defineEmits<{
  play: [item: AiSpeechRespVO]
  again: [item: AiSpeechRespVO]
}>()

const message = useMessage()
const { t } = useI18n()

const visible = ref(false)
const loading = ref(false)
const detailData = ref<AiSpeechRespVO>()

const statusTagType = computed(() => {
  switch (detailData.value?.status) {
    case AiSpeechStatusEnum.SUCCESS:
      return 'success'
    case AiSpeechStatusEnum.FAIL:
      return 'danger'
    default:
      return 'primary'
  }
})

/** 打开：只能查看本人的语音 */
async function open(id: number) {
  visible.value = true
  detailData.value = undefined
  loading.value = true
  try {
    detailData.value = await getSpeechMy(id)
  } catch {
    visible.value = false
  } finally {
    loading.value = false
  }
}

/** 列表轮询拿到新结果时，同步更新详情 */
function update(item: AiSpeechRespVO) {
  if (visible.value && detailData.value?.id === item.id) {
    detailData.value = item
  }
}

/** 删除后：正在查看的关闭 */
function closeIf(id: number) {
  if (detailData.value?.id === id) {
    visible.value = false
  }
}
defineExpose({ open, update, closeIf })

function handleAgain() {
  if (detailData.value) {
    emit('again', detailData.value)
    visible.value = false
  }
}

async function copyText() {
  if (!detailData.value) {
    return
  }
  const { copy, copied, isSupported } = useClipboard({
    legacy: true,
    source: detailData.value.inputText
  })
  if (!isSupported) {
    message.error(t('common.copyError'))
    return
  }
  await copy()
  if (unref(copied)) {
    message.success(t('common.copySuccess'))
  }
}
</script>

<template>
  <el-drawer v-model="visible" title="语音详情" size="480px">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="flex flex-wrap items-center gap-8px">
          <el-tag :type="statusTagType">{{
            AiSpeechStatusLabels[detailData.status] || '-'
          }}</el-tag>
          <el-button
            type="primary"
            size="small"
            :disabled="!canPlaySpeech(detailData)"
            @click="emit('play', detailData)"
          >
            <Icon icon="ep:video-play" class="mr-4px" /> 播放
          </el-button>
          <el-button
            size="small"
            :disabled="!canPlaySpeech(detailData)"
            @click="downloadSpeech(detailData)"
          >
            <Icon icon="ep:download" class="mr-4px" /> 下载
          </el-button>
          <el-button size="small" @click="handleAgain">
            <Icon icon="ep:refresh-right" class="mr-4px" /> 再次生成
          </el-button>
        </div>
        <div
          v-if="detailData.status === AiSpeechStatusEnum.FAIL"
          class="mt-10px break-all text-12px text-[var(--el-color-danger)]"
        >
          <Icon icon="ep:warning-filled" class="mr-2px" />
          {{ detailData.errorMessage || '生成失败' }}
        </div>

        <el-descriptions :column="1" border size="small" class="mt-16px">
          <el-descriptions-item label="平台">
            {{ getDictLabel(DICT_TYPE.AI_PLATFORM, detailData.platform) || detailData.platform }}
          </el-descriptions-item>
          <el-descriptions-item label="模型">{{ detailData.model }}</el-descriptions-item>
          <el-descriptions-item label="音色">
            {{ getSpeechVoiceLabel(detailData) }}
          </el-descriptions-item>
          <el-descriptions-item label="音频格式">
            {{ getSpeechFormatLabel(detailData.format) }}
          </el-descriptions-item>
          <el-descriptions-item label="语速">{{
            formatSpeechSpeed(detailData.speed)
          }}</el-descriptions-item>
          <el-descriptions-item label="音频大小">
            {{ formatSpeechSize(detailData.audioSize) }}
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ formatDateTime(detailData.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="完成时间">
            {{ detailData.finishTime ? formatDateTime(detailData.finishTime) : '-' }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="mb-8px mt-20px flex items-center justify-between">
          <span class="font-bold">朗读文本</span>
          <el-button link type="primary" @click="copyText">
            <Icon icon="ep:copy-document" class="mr-2px" /> 复制
          </el-button>
        </div>
        <div
          class="max-h-420px overflow-y-auto whitespace-pre-wrap break-all rounded-4px bg-[var(--el-fill-color-light)] p-14px text-13px leading-22px"
        >
          {{ detailData.inputText }}
        </div>
      </template>
    </div>
  </el-drawer>
</template>
