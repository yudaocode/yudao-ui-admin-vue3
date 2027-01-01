<!-- 答卷列表中单个题目的单元格：签名与图片附件展示缩略图，其它附件可下载，文本可复制 -->
<script lang="ts" setup>
import type { SurveyFileAnswer, SurveyQuestion } from '@/api/survey/types'

import { useClipboard } from '@/hooks/web/useClipboard'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { downloadFileFromUrl } from '@/utils/download'
import { getFileNameFromUrl, isImageFile } from '@/utils/file'
import { isUrl } from '@/utils/validator'
import { getProp, toText } from '@/views/survey/components/schema'
import { SurveyColorSwatch } from '@/views/survey/components/widgets'
import { getAnswerFiles } from '@/views/survey/utils'

defineOptions({ name: 'SurveyDataAnswerCell' })
const props = defineProps<{
  question: SurveyQuestion // 答卷所属版本的题目
  value?: unknown // 答案
  text: string // 答案文本
}>()

const MAX_IMAGE_COUNT = 3 // 最多展示的缩略图数，其余在预览中切换查看
const MAX_FILE_COUNT = 2 // 最多展示的附件数

const message = useMessage()
const { copy } = useClipboard()

const textRef = ref<HTMLElement>()
const overflowed = ref(false) // 文本是否被截断，截断时才显示完整内容的提示

const signatureUrl = computed(() => {
  const url = props.question.type === SurveyQuestionTypeEnum.SIGNATURE ? toText(props.value) : ''
  return isUrl(url) ? url : ''
})
const uploadFiles = computed(() => {
  const files =
    props.question.type === SurveyQuestionTypeEnum.UPLOAD ? getAnswerFiles(props.value) : []
  return files.every((file) => isUrl(file.url)) ? files : []
}) // 存在不合法的地址时为空，按文本展示全部文件名
const imageUrls = computed(() => uploadFiles.value.filter(isImage).map((file) => file.url))
const files = computed(() => uploadFiles.value.filter((file) => !isImage(file)))
const hiddenFileNames = computed(() =>
  files.value.slice(MAX_FILE_COUNT).map(getFileName).join('、')
)

/** 是否按图片展示 */
function isImage(file: SurveyFileAnswer): boolean {
  return (
    getProp(props.question, 'uploadKind') === 'image' ||
    isImageFile(toText(file.name)) ||
    isImageFile(getFileNameFromUrl(file.url))
  )
}

/** 获取文件名 */
function getFileName(file: SurveyFileAnswer): string {
  return toText(file.name) || getFileNameFromUrl(file.url)
}

/** 下载附件 */
function handleDownload(file: SurveyFileAnswer) {
  return downloadFileFromUrl({ source: file.url, fileName: getFileName(file) })
}

/** 更新文本是否被截断 */
function handleMouseEnter() {
  const element = textRef.value
  overflowed.value = !!element && element.scrollWidth > element.clientWidth
}

/** 复制完整的答案文本 */
async function handleCopy() {
  if (await copy(props.text)) {
    message.success('已复制')
  } else {
    message.error('复制失败，请手动复制')
  }
}
</script>

<template>
  <!-- 手写签名 -->
  <ElImage
    v-if="signatureUrl"
    :src="signatureUrl"
    :preview-src-list="[signatureUrl]"
    fit="contain"
    preview-teleported
    alt="签名"
    class="h-28px w-48px border border-[var(--el-border-color-lighter)] rounded-4px border-solid bg-white align-middle"
    @click.stop
  >
    <template #error>
      <div class="h-full flex items-center justify-center text-[var(--el-text-color-placeholder)]">
        <Icon icon="ep:picture" />
      </div>
    </template>
  </ElImage>

  <!-- 图片与附件 -->
  <div v-else-if="uploadFiles.length" class="flex flex-col items-start gap-4px" @click.stop>
    <div v-if="imageUrls.length" class="flex items-center gap-4px">
      <ElImage
        v-for="(url, index) in imageUrls.slice(0, MAX_IMAGE_COUNT)"
        :key="`${url}-${index}`"
        :src="url"
        :preview-src-list="imageUrls"
        :initial-index="index"
        fit="cover"
        preview-teleported
        class="h-32px w-32px shrink-0 border border-[var(--el-border-color-lighter)] rounded-4px border-solid"
      >
        <template #error>
          <div
            class="h-full flex items-center justify-center text-[var(--el-text-color-placeholder)]"
          >
            <Icon icon="ep:picture" />
          </div>
        </template>
      </ElImage>
      <ElTag v-if="imageUrls.length > MAX_IMAGE_COUNT" type="info" size="small">
        +{{ imageUrls.length - MAX_IMAGE_COUNT }}
      </ElTag>
    </div>
    <ElButton
      v-for="(file, index) in files.slice(0, MAX_FILE_COUNT)"
      :key="`${file.url}-${index}`"
      link
      type="primary"
      :title="`下载 ${getFileName(file)}`"
      class="max-w-full !ml-0 [&>span]:min-w-0"
      @click="handleDownload(file)"
    >
      <Icon icon="ep:document" class="mr-4px shrink-0" />
      <span class="truncate">{{ getFileName(file) }}</span>
    </ElButton>
    <ElTag v-if="hiddenFileNames" type="info" size="small" :title="hiddenFileNames">
      +{{ files.length - MAX_FILE_COUNT }}
    </ElTag>
  </div>

  <!-- 文本 -->
  <div v-else-if="text" class="group flex items-center gap-4px" @mouseenter="handleMouseEnter">
    <SurveyColorSwatch v-if="question.type === SurveyQuestionTypeEnum.COLOR" :color="text" />
    <ElTooltip :disabled="!overflowed" :persistent="false" placement="top">
      <template #content>
        <div class="max-h-300px max-w-480px overflow-y-auto whitespace-pre-wrap break-all">
          {{ text }}
        </div>
      </template>
      <span ref="textRef" class="min-w-0 truncate">{{ text }}</span>
    </ElTooltip>
    <ElButton
      link
      type="primary"
      title="复制"
      aria-label="复制答案"
      class="shrink-0 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
      @click.stop="handleCopy"
    >
      <Icon icon="ep:copy-document" />
    </ElButton>
  </div>
</template>
