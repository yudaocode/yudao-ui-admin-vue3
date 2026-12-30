<!-- 考场的单道试题 -->
<script lang="ts" setup>
import type { AnswerDraft } from './use-answer-queue'

import type { ExamPortalAnswerEnterQuestionRespVO } from '@/api/exam/portal/answer'

import { DICT_TYPE, ExamQuestionTypeEnum } from '@/utils/constants'
import {
  ExamAnswerForm,
  ExamBlankStem,
  ExamQuestionMedia,
  ExamRichText
} from '@/views/exam/question/components'

defineOptions({ name: 'ExamAnswerQuestion' })

const props = defineProps<{
  question: ExamPortalAnswerEnterQuestionRespVO // 试题
  answer: AnswerDraft // 作答
  total: number // 总题数
  disabled: boolean // 是否锁定作答
  offline: boolean // 是否断网；断网时不能上传附件
  onPlayAudio: () => Promise<boolean> // 每轮播放听力音频前的回调，返回是否允许播放
}>()
const emit = defineEmits<{
  change: [userAnswer: string[]] // 修改作答
  flag: [flagged: boolean] // 修改标记
  blur: [] // 离开输入框
}>()

const isBlankStem = computed(
  () => props.question.type === ExamQuestionTypeEnum.BLANK && !!props.question.blankCount
) // 是否在题干的空位处填写
</script>

<template>
  <div :id="`exam-question-${question.id}`" class="text-16px" @focusout="emit('blur')">
    <div class="flex flex-wrap items-center gap-10px">
      <DictTag :type="DICT_TYPE.EXAM_QUESTION_TYPE" :value="question.type" />
      <span>第 {{ question.sort }} / {{ total }} 题</span>
      <span class="text-[var(--el-text-color-secondary)]">{{ question.fullScore }} 分</span>
      <span v-if="question.ruleText" class="text-[var(--el-text-color-secondary)]">
        {{ question.ruleText }}
      </span>
      <ElButton
        class="ml-auto"
        :disabled="disabled"
        :type="answer.flagged ? 'warning' : 'default'"
        plain
        size="small"
        @click="emit('flag', !answer.flagged)"
      >
        <Icon class="mr-4px" icon="ep:flag" />
        {{ answer.flagged ? '取消标记' : '标记' }}
      </ElButton>
    </div>
    <!-- 填空题：在题干的空位处填写 -->
    <ExamBlankStem
      v-if="isBlankStem"
      :blank-count="question.blankCount!"
      :disabled="disabled"
      :model-value="answer.userAnswer"
      :stem="question.stem"
      class="my-16px"
      @update:model-value="emit('change', $event)"
    />
    <ExamRichText
      v-else
      :content="question.stem"
      class="my-16px leading-[1.8] [overflow-wrap:anywhere]"
    />
    <ExamQuestionMedia
      :disabled="disabled"
      :enforce-limit="true"
      :media-config="question.mediaConfig"
      :on-play-audio="onPlayAudio"
      :play-count="question.audioPlayCount ?? 0"
      class="mb-16px"
    />
    <ExamAnswerForm
      v-if="!isBlankStem"
      :allow-attachment="question.allowAttachment"
      :attachment-disabled="offline"
      :blank-count="question.blankCount"
      :disabled="disabled"
      :model-value="answer.userAnswer"
      :options="question.options"
      :type="question.type"
      @update:model-value="emit('change', $event)"
    />
  </div>
</template>
