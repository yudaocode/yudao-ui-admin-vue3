<!-- 识图填入：选择或拍摄图片，识别后回填到题目；没有开启或后端没有配置时不展示 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import { openFilePicker, useSurveyText } from '@/views/survey/utils'

import { getOcrConfig, isAcceptedFile } from '../../schema'
import { useRenderContext } from '../context'
import { compressImage } from './local-file'

defineOptions({ name: 'SurveyOcrButton' })

const props = defineProps<{
  question: SurveyQuestion // 发起识别的题目
  label: string // 按钮文案
  disabled?: boolean // 是否不可作答
}>()

const emit = defineEmits<{ success: [file: File] }>()

const MAX_IMAGE_MB = 5 // 单张图片上限，单位 MB；服务端按实际配置再次校验
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.bmp'] // 服务端支持识别的图片

const t = useSurveyText()
const message = useMessage()
const { mode, ocrEnabled, recognizeOcr } = useRenderContext()

const inputRef = ref<HTMLInputElement>()
const recognizing = ref(false)
const failure = ref('') // 识别失败的原因

const visible = computed(
  () => ocrEnabled.value && !props.disabled && !!getOcrConfig(props.question)
)
const isPreview = computed(() => mode.value === 'preview')

/** 识别并回填 */
async function recognize(source: File) {
  if (!isAcceptedFile(source.name, true, IMAGE_EXTENSIONS)) {
    failure.value = t('ocrFileType')
    return
  }
  const file = await compressImage(source)
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    failure.value = t('ocrTooLarge', { size: MAX_IMAGE_MB })
    return
  }
  const items = await recognizeOcr(props.question.key, file)
  if (items.length > 0) {
    message.success(t('ocrSuccess', { count: items.length }))
  } else {
    message.warning(t('ocrEmpty'))
  }
  emit('success', source)
}

/** 选择图片后立即识别 */
async function handleSelect(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // 允许再次选择同一个文件
  if (!file) {
    return
  }
  failure.value = ''
  recognizing.value = true
  try {
    await recognize(file)
  } catch (error) {
    failure.value = (error instanceof Error && error.message) || t('ocrFailed')
  } finally {
    recognizing.value = false
  }
}
</script>

<template>
  <div v-if="visible" class="mt-8px">
    <input
      ref="inputRef"
      type="file"
      class="hidden"
      tabindex="-1"
      accept="image/*"
      @change="handleSelect"
    />
    <div class="flex flex-wrap items-center gap-8px">
      <ElButton
        type="primary"
        plain
        :disabled="isPreview"
        :loading="recognizing"
        @click="openFilePicker(inputRef)"
      >
        <Icon v-if="!recognizing" icon="ep:camera" class="mr-5px" />
        {{ recognizing ? t('ocrRecognizing') : label }}
      </ElButton>
      <span v-if="isPreview" class="text-12px text-[var(--survey-text-secondary)]">
        {{ t('ocrPreview') }}
      </span>
    </div>
    <div v-if="failure" class="mt-6px text-13px text-[var(--el-color-danger)]" role="alert">
      {{ failure }}
    </div>
  </div>
</template>
