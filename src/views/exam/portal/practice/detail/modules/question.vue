<!-- 刷题题面：作答、判分结果、简答题自评与背题 -->
<script lang="ts" setup>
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
import {
  ExamAnswerForm,
  ExamBlankStem,
  ExamQuestionMedia,
  ExamQuestionView,
  ExamRichText
} from '@/views/exam/question/components'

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
const answerVisible = defineModel<boolean>('answerVisible', { required: true }) // 背题模式是否显示答案

const isEssay = computed(() => props.question.type === ExamQuestionTypeEnum.ESSAY)
const isBlankStem = computed(
  () => props.question.type === ExamQuestionTypeEnum.BLANK && !!props.question.blankCount
) // 是否在题干的空位处填写
const isRecite = computed(() => props.mode === ExamPracticeModeEnum.RECITE)
const waitJudge = computed(() => props.result?.result === ExamAnswerResultEnum.NONE)
const removeStreak = computed(() => props.result?.wrongRemoveStreak ?? 3) // 连对多少次后，移出错题本
const favoriteCanceled = computed(
  () => props.mode === ExamPracticeModeEnum.FAVORITE && !props.question.favorite
) // 收藏专项中已取消收藏；服务端只允许作答已收藏的试题
const answerDisabled = computed(() => props.submitting || favoriteCanceled.value)
</script>

<template>
  <div class="mb-16px flex flex-wrap items-center gap-10px">
    <DictTag :type="DICT_TYPE.EXAM_QUESTION_TYPE" :value="question.type" />
    <DictTag :type="DICT_TYPE.EXAM_QUESTION_DIFFICULTY" :value="question.difficulty" />
    <div class="ml-auto">
      <ElButton v-if="isRecite" link type="primary" @click="answerVisible = !answerVisible">
        <Icon :icon="answerVisible ? 'ep:hide' : 'ep:view'" class="mr-4px" />
        {{ answerVisible ? '隐藏答案' : '显示答案' }}
      </ElButton>
      <ElButton link type="primary" @click="emit('favorite')">
        <Icon :icon="question.favorite ? 'ep:star-filled' : 'ep:star'" class="mr-4px" />
        {{ question.favorite ? '取消收藏' : '收藏' }}
      </ElButton>
    </div>
  </div>

  <!-- 背题：直接展示答案与解析 -->
  <ExamQuestionView
    v-if="isRecite"
    :analysis="answerVisible ? question.analysis : undefined"
    :media-config="question.mediaConfig"
    :options="question.options"
    :score-rule="question.scoreRule"
    :show-type="false"
    :standard-answer="answerVisible ? question.standardAnswer : undefined"
    :stem="question.stem"
    :type="question.type"
  />
  <!-- 已判分：展示答案与解析 -->
  <template v-else-if="result">
    <ExamQuestionView
      :analysis="result.analysis"
      :media-config="question.mediaConfig"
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
            连续答对 {{ result.rightStreak }} / {{ removeStreak }} 次，满
            {{ removeStreak }} 次自动移出错题本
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
    <!-- 填空题：在题干的空位处填写 -->
    <ExamBlankStem
      v-if="isBlankStem"
      v-model="userAnswer"
      :blank-count="question.blankCount!"
      :disabled="answerDisabled"
      :stem="question.stem"
      class="mb-16px text-16px"
      @change="emit('change')"
    />
    <ExamRichText
      v-else
      :content="question.stem"
      class="mb-16px text-16px leading-[1.8] [overflow-wrap:anywhere]"
    />
    <ExamQuestionMedia :media-config="question.mediaConfig" class="mb-16px" />
    <ExamAnswerForm
      v-if="!isBlankStem"
      v-model="userAnswer"
      :blank-count="question.blankCount"
      :disabled="answerDisabled"
      :options="question.options"
      :type="question.type"
      @change="emit('change')"
    />
    <div v-if="favoriteCanceled" class="mt-16px text-[var(--el-text-color-secondary)]">
      已取消收藏，重新收藏后可以继续作答
    </div>
    <ElButton
      :disabled="favoriteCanceled || (userAnswer.length === 0 && !isEssay)"
      :loading="submitting"
      class="mt-16px"
      type="primary"
      @click="emit('submit')"
    >
      {{ isEssay ? '查看参考答案' : '提交答案' }}
    </ElButton>
  </template>
</template>
