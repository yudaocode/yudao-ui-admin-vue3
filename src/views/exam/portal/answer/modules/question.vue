<!-- 考场的单道试题 -->
<script lang="ts" setup>
// TODO DONE @AI：question？；已重命名为 modules/question.vue，目录已表达归属，不再重复 answer 前缀
import type { AnswerDraft } from './use-answer-queue'

import type { ExamPortalAnswerEnterQuestionRespVO } from '@/api/exam/portal/answer'

import { DICT_TYPE } from '@/utils/constants'
import { ExamAnswerForm } from '@/views/exam/question/components'

defineOptions({ name: 'ExamAnswerQuestion' })

defineProps<{
  question: ExamPortalAnswerEnterQuestionRespVO // 试题
  answer: AnswerDraft // 作答
  total: number // 总题数
  disabled: boolean // 是否锁定作答
  offline: boolean // 是否断网；断网时不能上传附件
}>()
const emit = defineEmits<{
  change: [userAnswer: string[]] // 修改作答
  flag: [flagged: boolean] // 修改标记
  blur: [] // 离开输入框
}>()
</script>

<template>
  <div :id="`exam-question-${question.id}`" class="answer-question" @focusout="emit('blur')">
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
    <div v-dompurify-html="question.stem" class="answer-question__stem"></div>
    <ExamAnswerForm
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

<style lang="scss" scoped>
.answer-question {
  font-size: 16px;

  &__stem {
    margin: 16px 0;
    line-height: 1.8;
    overflow-wrap: anywhere;

    :deep(p) {
      margin: 0;
    }

    :deep(img) {
      max-width: 100%;
    }
  }
}
</style>
