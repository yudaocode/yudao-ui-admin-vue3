<!-- 试题展示：题干、选项、作答、答案与解析 -->
<script lang="ts" setup>
import type { ExamQuestionOption, ExamQuestionStandardAnswer } from '@/api/exam/question'

import { DICT_TYPE, ExamQuestionTypeEnum } from '@/utils/constants'
import { formatOptionKeys, formatUserAnswer, getOptionLetter } from '@/views/exam/utils'

defineOptions({ name: 'ExamQuestionView' })

const props = withDefaults(
  defineProps<{
    type: number // 题型，参见 ExamQuestionTypeEnum 枚举
    stem?: string // 题干
    options?: ExamQuestionOption[] // 选项列表
    standardAnswer?: ExamQuestionStandardAnswer // 标准答案；不传时不展示
    analysis?: string // 答案解析
    userAnswer?: string[] // 考生作答；不传时不展示
    index?: number // 题号
    score?: number // 分值
    showType?: boolean // 是否展示题型
  }>(),
  {
    stem: '',
    options: () => [],
    standardAnswer: undefined,
    analysis: undefined,
    userAnswer: undefined,
    index: undefined,
    score: undefined,
    showType: true
  }
)

const isEssay = computed(() => props.type === ExamQuestionTypeEnum.ESSAY)
const isBlank = computed(() => props.type === ExamQuestionTypeEnum.BLANK)
const isJudge = computed(() => props.type === ExamQuestionTypeEnum.JUDGE)
const answerText = computed(() => {
  if (!props.standardAnswer) {
    return ''
  }
  if (isBlank.value) {
    return (props.standardAnswer.blanks ?? [])
      .map((values, index) => `第 ${index + 1} 空：${values.join(' 或 ')}`)
      .join('；')
  }
  return isEssay.value
    ? props.standardAnswer.text
    : formatOptionKeys(props.type, props.standardAnswer.values, props.options)
})
const userAnswerText = computed(() => formatUserAnswer(props.type, props.userAnswer, props.options))
const attachments = computed(() => (isEssay.value ? (props.userAnswer ?? []).slice(1) : [])) // 简答题的附件

/** 选项的样式：标准答案为绿色，选错的为红色 */
function getOptionClass(key?: string) {
  if (!key) {
    return ''
  }
  if (props.standardAnswer?.values?.includes(key)) {
    return 'border-[var(--el-color-success-light-5)] bg-[var(--el-color-success-light-9)]'
  }
  if (props.userAnswer?.includes(key)) {
    return props.standardAnswer
      ? 'border-[var(--el-color-danger-light-5)] bg-[var(--el-color-danger-light-9)]'
      : 'border-[var(--el-color-primary-light-5)] bg-[var(--el-color-primary-light-9)]'
  }
  return 'border-[var(--el-border-color-lighter)]'
}

/** 附件的展示名称；文件名不是合法的 URI 编码时，原样展示 */
function getFileName(url: string) {
  const raw = url.slice(url.lastIndexOf('/') + 1)
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

/** 附件地址是否可以打开：只允许 http、https 与站内相对地址 */
function isSafeUrl(url: string) {
  return /^(?:https?:\/\/|\/(?!\/))/i.test(url)
}
</script>

<template>
  <div class="leading-[1.7]">
    <div class="flex items-start gap-8px">
      <span v-if="index" class="flex-none font-bold">{{ index }}.</span>
      <DictTag
        v-if="showType"
        class="flex-none"
        :type="DICT_TYPE.EXAM_QUESTION_TYPE"
        :value="type"
      />
      <div
        v-dompurify-html="stem"
        class="question-view__html min-w-0 flex-1 [overflow-wrap:anywhere]"
      ></div>
      <span v-if="score !== undefined" class="flex-none text-[var(--el-text-color-secondary)]">
        {{ score }} 分
      </span>
    </div>
    <!-- 选项：纯文本展示 -->
    <div v-if="!isJudge && options?.length" class="mt-10px flex flex-col gap-6px">
      <div
        v-for="(option, optionIndex) in options"
        :key="option.key"
        class="flex gap-8px rounded-4px border border-solid px-12px py-6px"
        :class="getOptionClass(option.key)"
      >
        <span class="flex-none font-bold">{{ getOptionLetter(optionIndex) }}.</span>
        <div class="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{{
          option.content
        }}</div>
      </div>
    </div>
    <!-- 作答与答案 -->
    <div v-if="userAnswer" class="mt-10px">
      <span class="text-[var(--el-text-color-secondary)]">考生作答：</span>
      <span class="whitespace-pre-wrap break-words">{{ userAnswerText }}</span>
      <div v-for="url in attachments" :key="url">
        <ElLink
          v-if="isSafeUrl(url)"
          :href="url"
          rel="noopener noreferrer"
          target="_blank"
          type="primary"
        >
          {{ getFileName(url) }}
        </ElLink>
        <span v-else class="break-all">{{ getFileName(url) }}</span>
      </div>
    </div>
    <div v-if="standardAnswer" class="mt-10px">
      <span class="text-[var(--el-text-color-secondary)]">
        {{ isEssay ? '参考答案：' : '标准答案：' }}
      </span>
      <span class="whitespace-pre-wrap break-words text-[var(--el-color-success)]">
        {{ answerText }}
      </span>
      <div
        v-if="standardAnswer.keywords?.length"
        class="mt-6px flex flex-wrap items-center gap-6px"
      >
        <span class="text-[var(--el-text-color-secondary)]">关键词：</span>
        <ElTag v-for="keyword in standardAnswer.keywords" :key="keyword" size="small" type="info">
          {{ keyword }}
        </ElTag>
      </div>
    </div>
    <div v-if="analysis" class="mt-10px flex">
      <span class="flex-none text-[var(--el-text-color-secondary)]">答案解析：</span>
      <div
        v-dompurify-html="analysis"
        class="question-view__html min-w-0 flex-1 [overflow-wrap:anywhere]"
      ></div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
/* 富文本内的段落与图片无法用原子类控制 */
.question-view__html {
  :deep(p) {
    margin: 0;
  }

  :deep(img) {
    max-width: 100%;
  }
}
</style>
