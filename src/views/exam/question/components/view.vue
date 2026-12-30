<!-- 试题展示：题干、选项、作答、答案与解析 -->
<script lang="ts" setup>
import type {
  ExamQuestionMediaConfig,
  ExamQuestionOption,
  ExamQuestionStandardAnswer,
  ExamScoreRule
} from '@/api/exam/question'

import { DICT_TYPE, ExamQuestionTypeEnum } from '@/utils/constants'
import { getFileNameFromUrl, isAudioUrl, isVideoUrl } from '@/utils/file'
import { isOpenableUrl } from '@/utils/url'
import {
  formatKeyword,
  formatOptionKeys,
  formatUserAnswer,
  formatWeight,
  getOptionLetter
} from '@/views/exam/utils'

import ExamQuestionMedia from './media.vue'
import ExamRichText from './rich-text.vue'

defineOptions({ name: 'ExamQuestionView' })

const props = withDefaults(
  defineProps<{
    type: number // 题型，参见 ExamQuestionTypeEnum 枚举
    stem?: string // 题干
    mediaConfig?: ExamQuestionMediaConfig // 多媒体配置
    options?: ExamQuestionOption[] // 选项列表
    standardAnswer?: ExamQuestionStandardAnswer // 标准答案；不传时不展示
    scoreRule?: ExamScoreRule // 判分规则；用于在答案中标注包含匹配与权重
    analysis?: string // 答案解析
    userAnswer?: string[] // 考生作答；不传时不展示
    index?: number // 题号
    score?: number // 分值
    showType?: boolean // 是否展示题型
  }>(),
  {
    stem: '',
    mediaConfig: undefined,
    options: () => [],
    standardAnswer: undefined,
    scoreRule: undefined,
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
      .map((values, index) => {
        const weight = formatWeight(props.scoreRule?.blankWeights?.[index])
        return `第 ${index + 1} 空${weight}：${values.join(' 或 ')}`
      })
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
      <ExamRichText :content="stem" class="min-w-0 flex-1 [overflow-wrap:anywhere]" />
      <span v-if="score !== undefined" class="flex-none text-[var(--el-text-color-secondary)]">
        {{ score }} 分
      </span>
    </div>
    <ExamQuestionMedia :media-config="mediaConfig" class="mt-10px" />
    <!-- 选项：纯文本展示 -->
    <div v-if="!isJudge && options?.length" class="mt-10px flex flex-col gap-6px">
      <div
        v-for="(option, optionIndex) in options"
        :key="option.key"
        class="flex gap-8px rounded-4px border border-solid px-12px py-6px"
        :class="getOptionClass(option.key)"
      >
        <span class="flex-none font-bold">{{ getOptionLetter(optionIndex) }}.</span>
        <ExamRichText
          :content="option.content"
          class="min-w-0 flex-1 [overflow-wrap:anywhere]"
          plain
        />
      </div>
    </div>
    <!-- 作答与答案 -->
    <div v-if="userAnswer" class="mt-10px">
      <span class="text-[var(--el-text-color-secondary)]">考生作答：</span>
      <span class="whitespace-pre-wrap break-words">{{ userAnswerText }}</span>
      <div v-for="url in attachments" :key="url">
        <template v-if="isOpenableUrl(url)">
          <audio
            v-if="isAudioUrl(url)"
            :src="url"
            class="mt-6px block h-40px max-w-440px w-full"
            controls
            preload="metadata"
          ></audio>
          <video
            v-else-if="isVideoUrl(url)"
            :src="url"
            class="mt-6px block max-h-240px max-w-440px rounded-6px bg-black"
            controls
            preload="metadata"
          ></video>
          <ElLink :href="url" rel="noopener noreferrer" target="_blank" type="primary">
            {{ getFileNameFromUrl(url) }}
          </ElLink>
        </template>
        <span v-else class="break-all">{{ getFileNameFromUrl(url) }}</span>
      </div>
    </div>
    <div v-if="standardAnswer" class="mt-10px">
      <span class="text-[var(--el-text-color-secondary)]">
        {{ isEssay ? '参考答案：' : '标准答案：' }}
      </span>
      <span class="whitespace-pre-wrap break-words text-[var(--el-color-success)]">
        {{ answerText }}
      </span>
      <ElTag v-if="isBlank && scoreRule?.blankContain" class="ml-6px" size="small" type="info">
        包含匹配
      </ElTag>
      <div
        v-if="standardAnswer.keywords?.length"
        class="mt-6px flex flex-wrap items-center gap-6px"
      >
        <span class="text-[var(--el-text-color-secondary)]">关键词：</span>
        <ElTag
          v-for="(keyword, keywordIndex) in standardAnswer.keywords"
          :key="keyword"
          size="small"
          type="info"
        >
          {{ formatKeyword(keyword, scoreRule?.keywordWeights?.[keywordIndex]) }}
        </ElTag>
      </div>
    </div>
    <div v-if="analysis" class="mt-10px flex">
      <span class="flex-none text-[var(--el-text-color-secondary)]">答案解析：</span>
      <ExamRichText :content="analysis" class="min-w-0 flex-1 [overflow-wrap:anywhere]" />
    </div>
  </div>
</template>
