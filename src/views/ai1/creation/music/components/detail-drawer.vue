<!-- AI 音乐：作品详情抽屉 -->
<script setup lang="ts">
import type { AiMusicRespVO } from '@/api/ai1/creation/music'

import { useClipboard } from '@vueuse/core'

import { getMusicDetail } from '@/api/ai1/creation/music'
import { DICT_TYPE, AiMusicGenerateModeEnum, AiMusicStatusEnum } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { formatDate, formatSeconds } from '@/utils/date'
import { getMusicTitle } from '@/views/ai1/utils'

defineOptions({ name: 'AiMusicDetailDrawer' })

const emit = defineEmits<{
  play: [item: AiMusicRespVO]
}>()

const message = useMessage()
const { t } = useI18n()

const visible = ref(false)
const loading = ref(false)
const detailData = ref<AiMusicRespVO>()

const canPlay = computed(
  () => detailData.value?.status === AiMusicStatusEnum.SUCCESS && !!detailData.value?.audioUrl
)
const sourceText = computed(() => {
  const item = detailData.value
  if (!item) {
    return ''
  }
  const mode = getDictLabel(DICT_TYPE.AI_GENERATE_MODE, item.generateMode)
  const prefix = mode ? `${mode} · ` : ''
  if (item.generateMode === AiMusicGenerateModeEnum.EXTEND && item.refMusicId) {
    const start = formatSeconds(item.extendSeconds)
    return `${prefix}续写自 #${item.refMusicId}，从 ${start} 起`
  }
  if (item.generateMode === AiMusicGenerateModeEnum.CONCAT && item.refMusicId) {
    return `${prefix}由续写作品 #${item.refMusicId} 与原曲合并`
  }
  return mode
})

/** 打开：本人或已公开的作品；无权查看时后端返回“音乐不存在” */
async function open(id: number) {
  visible.value = true
  detailData.value = undefined
  loading.value = true
  try {
    detailData.value = await getMusicDetail(id)
  } catch {
    visible.value = false
  } finally {
    loading.value = false
  }
}

/** 复制链接：当前页面地址 + ?id= */
async function copyLink() {
  if (!detailData.value) {
    return
  }
  const url = new URL(window.location.href)
  url.search = `?id=${detailData.value.id}`
  url.hash = ''
  const { copy, copied, isSupported } = useClipboard({ legacy: true, source: url.toString() })
  if (!isSupported) {
    message.error(t('common.copyError'))
    return
  }
  await copy()
  if (unref(copied)) {
    message.success(t('common.copySuccess'))
  }
}

/** 供父组件打开详情抽屉 */
defineExpose({ open })
</script>

<template>
  <el-drawer v-model="visible" title="作品详情" size="460px">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="flex gap-16px">
          <el-image
            :src="detailData.coverUrl"
            :preview-src-list="detailData.coverUrl ? [detailData.coverUrl] : []"
            preview-teleported
            fit="cover"
            class="h-120px w-120px flex-shrink-0 rounded-8px bg-[var(--el-fill-color)]"
          >
            <template #error>
              <div class="h-full w-full flex items-center justify-center">
                <Icon icon="ep:headset" :size="32" />
              </div>
            </template>
          </el-image>
          <div class="min-w-0 flex-1">
            <div class="break-all text-20px font-bold">{{ getMusicTitle(detailData.title) }}</div>
            <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
              {{ detailData.tags || detailData.prompt || '' }}
            </div>
            <div class="mt-8px text-13px">{{ detailData.userNickname || '' }}</div>
            <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
              {{ formatDate(detailData.createTime, 'YYYY-MM-DD HH:mm') }} · {{ detailData.model }} ·
              {{ formatSeconds(detailData.duration) }}
            </div>
            <div class="mt-10px flex flex-wrap gap-8px">
              <el-button
                type="primary"
                size="small"
                :disabled="!canPlay"
                @click="emit('play', detailData)"
              >
                <Icon icon="ep:video-play" class="mr-4px" /> 播放 {{ detailData.playCount || 0 }}
              </el-button>
              <el-button size="small" @click="copyLink">复制链接</el-button>
              <el-button
                v-if="canPlay"
                size="small"
                tag="a"
                :href="detailData.audioUrl"
                download
                target="_blank"
              >
                下载
              </el-button>
            </div>
          </div>
        </div>

        <div v-if="detailData.status !== AiMusicStatusEnum.SUCCESS" class="mt-16px">
          <DictTag :type="DICT_TYPE.AI_MUSIC_STATUS" :value="detailData.status" />
          <span
            v-if="detailData.status === AiMusicStatusEnum.FAIL"
            class="ml-8px text-12px text-[var(--el-color-danger)]"
          >
            {{ detailData.errorMessage }}
          </span>
        </div>

        <div class="mb-8px mt-20px font-bold">歌词</div>
        <div
          class="max-h-420px overflow-y-auto whitespace-pre-wrap rounded-4px bg-[var(--el-fill-color-light)] p-14px text-13px leading-22px"
        >
          {{ detailData.lyric || (detailData.makeInstrumental ? '纯音乐，无歌词' : '暂无歌词') }}
        </div>

        <div class="mb-6px mt-20px font-bold">来源</div>
        <div class="text-12px text-[var(--el-text-color-secondary)]">{{ sourceText }}</div>

        <template v-if="detailData.videoUrl">
          <div class="mb-8px mt-20px font-bold">视频</div>
          <el-button
            size="small"
            type="primary"
            plain
            tag="a"
            :href="detailData.videoUrl"
            target="_blank"
          >
            <Icon icon="ep:video-play" class="mr-4px" /> 在线查看
          </el-button>
          <el-button size="small" tag="a" :href="detailData.videoUrl" download target="_blank">
            下载视频
          </el-button>
        </template>
      </template>
    </div>
  </el-drawer>
</template>
