<!-- 文件与图片上传 -->
<script lang="ts" setup>
import type { SurveyFileAnswer } from '@/api/survey/types'

import type { SurveyWidgetProps } from './types'

import { openFilePicker, useSurveyText } from '@/views/survey/utils'

import {
  asKeys,
  asList,
  getIntProp,
  getNumberProp,
  getProp,
  isAcceptedFile,
  SURVEY_MAX_UPLOAD_COUNT
} from '../schema'
import { useRenderContext } from './context'
import { compressImage, useFileSaver } from './controls/local-file'
import OcrButton from './controls/ocr-button.vue'

defineOptions({ name: 'SurveyUpload' })

const DEFAULT_MAX_UPLOAD_MB = 10 // 默认的单文件上限，单位 MB；服务端按实际配置再次校验

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const t = useSurveyText()
const context = useRenderContext()
const { saveFile, getFileUrl } = useFileSaver(context)

const inputRef = ref<HTMLInputElement>()
const uploadingName = ref('') // 正在上传的文件名
const failures = ref<string[]>([]) // 未能上传的原因

const isImage = computed(() => getProp(props.question, 'uploadKind') === 'image')
const files = computed<SurveyFileAnswer[]>(() => asList(modelValue.value))
const accept = computed(() =>
  asKeys(getProp(props.question, 'accept')).map(
    (item) => `.${item.trim().toLowerCase().replace(/^\./, '')}`
  )
)
const maxCount = computed(() =>
  Math.max(1, Math.min(SURVEY_MAX_UPLOAD_COUNT, getIntProp(props.question, 'maxCount', 1)))
)
const maxSizeMb = computed(() => {
  const limits = [
    getNumberProp(props.question, 'maxSizeMb') ?? 0,
    context.maxUploadMb.value ?? DEFAULT_MAX_UPLOAD_MB
  ].filter((value) => value > 0)
  return limits.length > 0 ? Math.min(...limits) : 0
})
const inputAccept = computed(() => {
  if (accept.value.length > 0) {
    return accept.value.join(',')
  }
  return isImage.value ? 'image/*' : undefined
})
const tip = computed(() =>
  [
    t('uploadMaxCount', { count: maxCount.value }),
    maxSizeMb.value > 0 ? t('uploadMaxSize', { size: maxSizeMb.value }) : '',
    accept.value.length > 0 ? t('uploadAccept', { types: accept.value.join(' ') }) : ''
  ]
    .filter(Boolean)
    .join(t('comma'))
)
const invalid = computed(() => (props.errors?.length ?? 0) > 0)

/** 格式化文件大小 */
function formatSize(size: number): string {
  return size >= 1024 * 1024
    ? `${(size / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`
}

/** 上传一个文件，返回失败原因 */
async function handleFile(source: File): Promise<string> {
  if (!isAcceptedFile(source.name, isImage.value, accept.value)) {
    return t('errorFileType')
  }
  const file = context.compact.value ? await compressImage(source) : source
  if (maxSizeMb.value > 0 && file.size > maxSizeMb.value * 1024 * 1024) {
    return t('uploadTooLarge', { size: maxSizeMb.value })
  }
  try {
    const answer = await saveFile(props.question.key, file)
    modelValue.value = [...files.value, answer]
    return ''
  } catch (error) {
    return (error instanceof Error && error.message) || t('uploadFailed')
  }
}

/** 选择文件后依次上传 */
async function handleSelect(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = Array.from(input.files ?? [])
  input.value = '' // 允许再次选择同一个文件
  await uploadFiles(selected)
}

/** 识别成功的图片同时作为本题附件，不用再选一次；已达上限或不符合类型要求时只回填 */
async function handleOcrSuccess(file: File) {
  if (
    files.value.length < maxCount.value &&
    isAcceptedFile(file.name, isImage.value, accept.value)
  ) {
    await uploadFiles([file])
  }
}

/** 依次上传 */
async function uploadFiles(selected: File[]) {
  failures.value = []
  const messages: string[] = []
  context.pendingUploads.value++ // 压缩与多个文件之间的间隙也算上传中
  try {
    for (const file of selected) {
      if (files.value.length >= maxCount.value) {
        messages.push(t('uploadOverCount', { count: maxCount.value }))
        break
      }
      uploadingName.value = file.name
      const message = await handleFile(file)
      if (message) {
        messages.push(t('uploadError', { name: file.name, message }))
      }
      // 等待答案回写后再判断数量
      await nextTick()
    }
  } finally {
    context.pendingUploads.value--
    uploadingName.value = ''
    failures.value = messages
  }
}

/** 移除文件 */
function handleRemove(index: number) {
  const list = files.value.filter((_, fileIndex) => fileIndex !== index)
  modelValue.value = list.length > 0 ? list : undefined
}
</script>

<template>
  <div class="survey-upload">
    <div v-if="readonly && files.length === 0" class="survey-upload__tip">{{
      t('unanswered')
    }}</div>
    <div v-if="files.length > 0" class="survey-upload__list" :class="{ 'is-image': isImage }">
      <div v-for="(file, index) in files" :key="file.url" class="survey-upload__file">
        <a
          :href="getFileUrl(file.url)"
          target="_blank"
          rel="noopener noreferrer"
          class="survey-upload__link"
        >
          <img v-if="isImage" :src="getFileUrl(file.url)" :alt="file.name" />
          <span class="survey-upload__name">{{ file.name }}</span>
        </a>
        <span class="survey-upload__size">{{ formatSize(file.size) }}</span>
        <button
          v-if="!readonly"
          type="button"
          class="survey-upload__remove"
          :disabled="disabled"
          :aria-label="t('removeItem', { name: file.name })"
          @click="handleRemove(index)"
        >
          {{ t('remove') }}
        </button>
      </div>
    </div>
    <template v-if="!readonly">
      <input
        ref="inputRef"
        type="file"
        class="hidden"
        tabindex="-1"
        :accept="inputAccept"
        :multiple="maxCount > 1"
        @change="handleSelect"
      />
      <button
        v-if="files.length < maxCount"
        type="button"
        class="survey-upload__button"
        :disabled="disabled || !!uploadingName"
        :aria-invalid="invalid || undefined"
        @click="openFilePicker(inputRef)"
      >
        <Icon icon="ep:upload" />
        <span v-if="uploadingName">{{ t('uploadingFile', { name: uploadingName }) }}</span>
        <span v-else>{{ isImage ? t('uploadImage') : t('uploadFile') }}</span>
      </button>
      <div class="survey-upload__tip">{{ tip }}</div>
      <OcrButton
        v-if="!child"
        :question="question"
        :label="t('ocrUpload')"
        :disabled="disabled"
        @success="handleOcrSuccess"
      />
      <div
        v-if="context.mode.value === 'preview' && !context.uploadFile.value && files.length > 0"
        class="survey-upload__tip"
      >
        {{ t('uploadPreview') }}
      </div>
      <div v-if="failures.length > 0" class="survey-upload__error" role="alert">
        <div v-for="message in failures" :key="message">{{ message }}</div>
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.survey-upload {
  max-width: 560px;

  &__list {
    display: grid;
    margin-bottom: 8px;
    gap: 8px;

    &.is-image {
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    }
  }

  &__file {
    display: flex;
    min-width: 0;
    padding: 8px 12px;
    border: 1px solid var(--survey-border);
    border-radius: 6px;
    align-items: center;
    gap: 8px;
  }

  &__link {
    min-width: 0;
    color: var(--survey-text);
    text-decoration: none;
    flex: 1;

    img {
      display: block;
      width: 100%;
      height: 100px;
      margin-bottom: 4px;
      object-fit: contain;
    }
  }

  &__list.is-image &__file {
    flex-wrap: wrap;
  }

  &__list.is-image &__link {
    flex: 1 0 100%;
  }

  &__name {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__size {
    font-size: 12px;
    color: var(--survey-text-secondary);
    white-space: nowrap;
  }

  &__remove {
    min-height: 32px;
    padding: 0 4px;
    margin-left: auto;
    color: var(--el-color-danger);
    white-space: nowrap;
    cursor: pointer;
    background: transparent;
    border: 0;
  }

  &__button {
    display: flex;
    width: 100%;
    min-height: 44px;
    padding: 8px 12px;
    font-size: 14px;
    color: var(--survey-primary);
    cursor: pointer;
    background: transparent;
    border: 1px dashed var(--survey-border);
    border-radius: 6px;
    align-items: center;
    justify-content: center;
    gap: 8px;
    overflow-wrap: anywhere;

    &:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }
  }

  &__tip {
    margin-top: 6px;
    font-size: 12px;
    color: var(--survey-text-secondary);
  }

  &__error {
    margin-top: 6px;
    font-size: 13px;
    color: var(--el-color-danger);
  }
}
</style>
