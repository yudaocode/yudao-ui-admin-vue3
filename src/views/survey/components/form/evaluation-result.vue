<!-- 测评结果：总分、等级、评语、各维度得分与逐题得分明细 -->
<script lang="ts" setup>
import type { SurveyScoreResultVO } from '@/api/survey/types'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

defineOptions({ name: 'SurveyEvaluationResult' })

const props = defineProps<{
  color: string // 主色，用于图表
  evaluation: SurveyScoreResultVO // 测评结果
}>()

const MIN_RADAR_AXES = 3 // 雷达图至少需要的维度数

const EvaluationRadar = defineAsyncComponent(() => import('./evaluation-radar.vue'))

const t = useSurveyText()

const expanded = ref(true) // 是否展开逐题得分明细
const radarDimensions = computed(() =>
  props.evaluation.dimensions.flatMap((item) =>
    item.rate === null || item.rate === undefined
      ? []
      : [{ name: item.name, rate: Math.max(0, Math.min(100, item.rate)) }]
  )
)
</script>

<template>
  <div class="evaluation-result">
    <div class="evaluation-result__total">
      <span class="evaluation-result__score">{{ evaluation.total }}</span>
      <span class="evaluation-result__max">{{ t('scoreMax', { max: evaluation.max }) }}</span>
    </div>
    <div v-if="evaluation.levelName" class="evaluation-result__level">
      {{ evaluation.levelName }}
    </div>
    <div v-if="evaluation.levelDescription" class="evaluation-result__description">
      {{ evaluation.levelDescription }}
    </div>
    <EvaluationRadar
      v-if="radarDimensions.length >= MIN_RADAR_AXES"
      :dimensions="radarDimensions"
      :color="color"
    />
    <div
      v-for="dimension in evaluation.dimensions"
      :key="dimension.key"
      class="evaluation-result__dimension"
    >
      <div class="evaluation-result__row">
        <span>{{ dimension.name }}</span>
        <span class="evaluation-result__value">
          {{ dimension.score }} / {{ dimension.max }}
          <template v-if="dimension.levelName">{{ t('comma') }}{{ dimension.levelName }}</template>
        </span>
      </div>
      <div v-if="dimension.rate !== null" class="evaluation-result__track">
        <div
          class="evaluation-result__bar"
          :style="{ width: `${Math.max(0, Math.min(100, dimension.rate))}%` }"
        ></div>
      </div>
      <div v-if="dimension.levelDescription" class="evaluation-result__description">
        {{ dimension.levelDescription }}
      </div>
    </div>
    <!-- 逐题得分明细 -->
    <div
      v-if="evaluation.questions && evaluation.questions.length > 0"
      class="evaluation-result__detail"
    >
      <div class="evaluation-result__header">
        <span>{{ t('scoreDetail', { count: evaluation.questions.length }) }}</span>
        <ElButton link type="primary" :aria-expanded="expanded" @click="expanded = !expanded">
          {{ expanded ? t('collapse') : t('expand') }}
        </ElButton>
      </div>
      <div v-show="expanded">
        <div
          v-for="question in evaluation.questions"
          :key="question.questionKey"
          class="evaluation-result__question"
        >
          <div class="evaluation-result__row">
            <span class="evaluation-result__title"
              >{{ question.number }}. {{ question.title }}</span
            >
            <ElTag :type="question.fullScore ? 'success' : 'info'" class="flex-none">
              {{ t('scoreWithMax', { score: question.score, max: question.max }) }}
            </ElTag>
          </div>
          <div class="evaluation-result__answer">
            {{ t('yourAnswer', { answer: question.answerText || t('unanswered') }) }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.evaluation-result {
  margin-top: 16px;
  text-align: left;

  &__total,
  &__level {
    text-align: center;
  }

  &__score {
    font-size: 40px;
    font-weight: 600;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    color: var(--survey-primary);
  }

  &__max,
  &__value {
    font-variant-numeric: tabular-nums;
    color: var(--survey-text-secondary);
  }

  &__level {
    font-size: 18px;
    font-weight: 600;
  }

  &__description {
    margin-top: 6px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  &__dimension {
    margin-top: 16px;
  }

  &__row {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }

  &__track {
    height: 8px;
    margin-top: 4px;
    overflow: hidden;
    background: var(--survey-border);
    border-radius: 4px;
  }

  &__bar {
    height: 100%;
    background: var(--survey-primary);
  }

  &__detail {
    margin-top: 24px;
  }

  &__header {
    display: flex;
    font-weight: 600;
    align-items: center;
    justify-content: space-between;
  }

  &__question {
    padding: 12px;
    margin-top: 8px;
    border: 1px solid var(--survey-border);
    border-radius: 4px;
  }

  &__title {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  &__answer {
    margin-top: 6px;
    font-size: 13px;
    color: var(--survey-text-secondary);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
}

@media print {
  .evaluation-result {
    &__dimension,
    &__question {
      break-inside: avoid;
    }

    // 标题不与首题分开
    &__header {
      break-after: avoid;
    }

    // 浏览器默认不打印背景色，得分条需要保留
    &__track,
    &__bar {
      print-color-adjust: exact;
    }
  }
}
</style>
