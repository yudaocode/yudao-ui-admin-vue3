<!-- 作答控件：考场与刷题共用 -->
<script lang="ts" setup>
import type { ExamQuestionOption } from '@/api/exam/question'

import { FileUpload } from '@/components/upload'
import { ExamJudgeAnswerOptions, ExamQuestionTypeEnum } from '@/utils/constants'
import { getFileNameFromUrl, isAudioUrl, isVideoUrl } from '@/utils/file'

import { getOptionLetter } from '@/views/exam/utils'

import ExamRichText from './rich-text.vue'

defineOptions({ name: 'ExamAnswerForm' })

const props = withDefaults(
  defineProps<{
    type: number // 题型，参见 ExamQuestionTypeEnum 枚举
    options?: ExamQuestionOption[] // 选项列表，已按展示顺序排列
    blankCount?: number // 填空题的空位数
    allowAttachment?: boolean // 简答题是否允许上传附件
    attachmentDisabled?: boolean // 是否暂时不能上传附件，例如断网
    disabled?: boolean // 是否禁用
  }>(),
  {
    options: () => [],
    blankCount: 0,
    allowAttachment: false,
    attachmentDisabled: false,
    disabled: false
  }
)
const emit = defineEmits<{ change: [] }>()

const modelValue = defineModel<string[]>({ default: () => [] }) // 考生作答：选择、判断为选项标识；填空为每个空的内容；简答的第 1 个元素为正文，其后为附件地址

const choices = computed(() => {
  if (props.type === ExamQuestionTypeEnum.JUDGE) {
    return ExamJudgeAnswerOptions.map((item) => ({
      key: item.value as string,
      content: item.label
    }))
  }
  return props.options ?? [] // 填空、简答没有选项，接口返回 null
})
const isJudge = computed(() => props.type === ExamQuestionTypeEnum.JUDGE)
const isMultiple = computed(() => props.type === ExamQuestionTypeEnum.MULTIPLE)
const attachments = computed({
  get: () => modelValue.value.slice(1),
  set: (value) => handleChange([modelValue.value[0] ?? '', ...value])
})
const mediaAttachments = computed(() =>
  attachments.value.filter((url) => isAudioUrl(url) || isVideoUrl(url))
) // 可以在线播放的音频、视频附件

/** 更新作答；全部为空时，统一为空数组 */
function handleChange(values: string[]) {
  modelValue.value = values.some((value) => value.trim()) ? values : []
  emit('change')
}

/** 选择选项：单选、判断替换，多选切换 */
function handleSelect(key?: string) {
  if (props.disabled || !key) {
    return
  }
  if (!isMultiple.value) {
    handleChange([key])
    return
  }
  const selected = modelValue.value.includes(key)
  handleChange(
    selected ? modelValue.value.filter((value) => value !== key) : [...modelValue.value, key].sort()
  )
}

/** 填写空位 */
function handleBlank(index: number, value: string) {
  const values = Array.from({ length: props.blankCount }, (_, i) => modelValue.value[i] ?? '')
  values[index] = value
  handleChange(values)
}

/** 填写简答 */
function handleEssay(value: string) {
  handleChange([value, ...modelValue.value.slice(1)])
}
</script>

<template>
  <div v-if="choices.length > 0" class="flex flex-col gap-10px" role="group" aria-label="选项">
    <button
      v-for="(option, index) in choices"
      :key="option.key"
      type="button"
      class="flex min-h-44px w-full cursor-pointer items-center gap-8px rounded-6px border border-solid px-14px py-10px leading-[1.6] outline-none transition-colors duration-200 [font-size:inherit] disabled:cursor-not-allowed enabled:hover:border-[var(--el-color-primary)] focus-visible:border-[var(--el-color-primary)]"
      :class="
        modelValue.includes(option.key!)
          ? 'border-[var(--el-color-primary)] bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
          : 'border-[var(--el-border-color)] bg-[var(--el-bg-color)] text-[var(--el-text-color-primary)]'
      "
      :aria-pressed="modelValue.includes(option.key!)"
      :disabled="disabled"
      @click="handleSelect(option.key)"
    >
      <!-- 选项可能打乱，字母按展示位置编排，提交的仍是选项标识 -->
      <span v-if="!isJudge" class="flex-none font-bold">{{ getOptionLetter(index) }}.</span>
      <!-- 选项为纯文本 -->
      <ExamRichText
        :content="option.content"
        class="min-w-0 flex-1 text-left [overflow-wrap:anywhere]"
        plain
      />
      <Icon v-if="modelValue.includes(option.key!)" class="flex-none" icon="ep:check" />
    </button>
  </div>
  <div v-else-if="type === ExamQuestionTypeEnum.BLANK" class="flex flex-col gap-10px">
    <ElInput
      v-for="index in blankCount"
      :key="index"
      :model-value="modelValue[index - 1] ?? ''"
      :disabled="disabled"
      :maxlength="500"
      :placeholder="`请输入第 ${index} 空的答案`"
      class="!max-w-500px"
      @update:model-value="handleBlank(index - 1, $event)"
    >
      <template #prepend>第 {{ index }} 空</template>
    </ElInput>
  </div>
  <div v-else>
    <ElInput
      :model-value="modelValue[0] ?? ''"
      :disabled="disabled"
      :maxlength="10000"
      :rows="8"
      placeholder="请输入答案"
      show-word-limit
      type="textarea"
      @update:model-value="handleEssay"
    />
    <FileUpload
      v-if="allowAttachment"
      v-model="attachments"
      :accept="[
        'doc',
        'docx',
        'xls',
        'xlsx',
        'pdf',
        'jpg',
        'jpeg',
        'png',
        'mp3',
        'wav',
        'm4a',
        'mp4',
        'webm'
      ]"
      :disabled="disabled || attachmentDisabled"
      :max-number="5"
      :max-size="50"
      class="mt-10px"
      directory="exam"
    />
    <!-- 音频、视频附件的预览 -->
    <div v-if="allowAttachment && mediaAttachments.length" class="mt-10px flex flex-col gap-10px">
      <div v-for="url in mediaAttachments" :key="url">
        <div class="mb-4px truncate text-12px text-[var(--el-text-color-secondary)]">
          {{ getFileNameFromUrl(url) }}
        </div>
        <audio
          v-if="isAudioUrl(url)"
          :src="url"
          class="block h-36px max-w-440px w-full"
          controls
          preload="metadata"
        ></audio>
        <video
          v-else
          :src="url"
          class="block max-h-200px max-w-440px rounded-6px bg-black"
          controls
          preload="metadata"
        ></video>
      </div>
    </div>
  </div>
</template>
