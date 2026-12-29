<!-- 刷题题面：作答、判分结果与简答题自评 -->
<script lang="ts" setup>
// TODO DONE @AI：question？；已重命名为 modules/question.vue，目录已表达归属，不再重复 practice 前缀
import type {
  ExamPortalPracticeAnswerRespVO,
  ExamPortalPracticeQuestionRespVO
} from '@/api/exam/portal/practice'

import {
  DICT_TYPE,
  ExamAnswerResultEnum,
  ExamPracticeModeEnum,
  ExamQuestionTypeEnum
} from '@/utils/constants'
import { ExamAnswerForm, ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamPracticeQuestion' })

const props = defineProps<{
  mode: number // 刷题模式
  question: ExamPortalPracticeQuestionRespVO // 当前试题
  result?: ExamPortalPracticeAnswerRespVO // 判分结果；为空表示未作答
  submitting: boolean // 是否提交中
}>()

const emit = defineEmits<{
  change: []
  favorite: []
  selfJudge: [right: boolean]
  submit: []
}>()

const userAnswer = defineModel<string[]>({ required: true }) // 当前作答

const isEssay = computed(() => props.question.type === ExamQuestionTypeEnum.ESSAY)
const waitJudge = computed(() => props.result?.result === ExamAnswerResultEnum.NONE)
</script>

<template>
  <div class="mb-16px flex flex-wrap items-center gap-10px">
    <DictTag :type="DICT_TYPE.EXAM_QUESTION_TYPE" :value="question.type" />
    <DictTag :type="DICT_TYPE.EXAM_QUESTION_DIFFICULTY" :value="question.difficulty" />
    <div class="ml-auto">
      <ElButton link type="primary" @click="emit('favorite')">
        <Icon :icon="question.favorite ? 'ep:star-filled' : 'ep:star'" class="mr-4px" />
        {{ question.favorite ? '取消收藏' : '收藏' }}
      </ElButton>
    </div>
  </div>

  <!-- 已判分：展示答案与解析 -->
  <template v-if="result">
    <ExamQuestionView
      :analysis="result.analysis"
      :standard-answer="result.standardAnswer"
      :options="question.options"
      :show-type="false"
      :stem="question.stem"
      :type="question.type"
      :user-answer="result.userAnswer"
    />
    <div v-if="!result.standardAnswer" class="mt-10px text-[var(--el-text-color-secondary)]">
      答案与解析将在考试公布答案后可见
    </div>
    <div class="mt-16px flex flex-wrap items-center gap-12px">
      <template v-if="waitJudge">
        <span>对照参考答案，这道题你答对了吗？</span>
        <ElButton :loading="submitting" type="success" @click="emit('selfJudge', true)">
          答对了
        </ElButton>
        <ElButton
          :loading="submitting"
          class="!ml-0"
          type="danger"
          @click="emit('selfJudge', false)"
        >
          答错了
        </ElButton>
      </template>
      <template v-else>
        <DictTag :type="DICT_TYPE.EXAM_ANSWER_RESULT" :value="result.result" />
        <span v-if="result.wrong" class="text-[var(--el-text-color-secondary)]">
          <template v-if="mode === ExamPracticeModeEnum.WRONG">
            连续答对 {{ result.rightStreak }} / 3 次，满 3 次自动移出错题本
          </template>
          <template v-else-if="result.result === ExamAnswerResultEnum.RIGHT">
            该题仍在错题本中，可在错题重练中移出
          </template>
          <template v-else>已加入错题本</template>
        </span>
        <span
          v-else-if="mode === ExamPracticeModeEnum.WRONG"
          class="text-[var(--el-color-success)]"
        >
          已掌握，移出错题本
        </span>
      </template>
    </div>
  </template>
  <!-- 未作答 -->
  <template v-else>
    <div v-dompurify-html="question.stem" class="practice-question__stem"></div>
    <ExamAnswerForm
      v-model="userAnswer"
      :blank-count="question.blankCount"
      :disabled="submitting"
      :options="question.options"
      :type="question.type"
      @change="emit('change')"
    />
    <ElButton
      :disabled="userAnswer.length === 0 && !isEssay"
      :loading="submitting"
      class="mt-16px"
      type="primary"
      @click="emit('submit')"
    >
      {{ isEssay ? '查看参考答案' : '提交答案' }}
    </ElButton>
  </template>
</template>

<style lang="scss" scoped>
.practice-question__stem {
  margin-bottom: 16px;
  font-size: 16px;
  line-height: 1.8;
  overflow-wrap: anywhere;

  :deep(p) {
    margin: 0;
  }

  :deep(img) {
    max-width: 100%;
  }
}
</style>
