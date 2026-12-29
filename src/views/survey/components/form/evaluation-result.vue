<!-- 测评结果：总分、等级、评语与各维度得分 -->
<script lang="ts" setup>
import type { SurveyScoreResultVO } from '@/api/survey/types'

defineOptions({ name: 'SurveyEvaluationResult' })

const props = defineProps<{
  color: string // 主色，用于图表
  evaluation: SurveyScoreResultVO // 测评结果
}>()

const MIN_RADAR_AXES = 3 // 雷达图至少需要的维度数

const EvaluationRadar = defineAsyncComponent(() => import('./evaluation-radar.vue'))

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
      <span class="evaluation-result__max">/ {{ evaluation.max }} 分</span>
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
          <template v-if="dimension.levelName">，{{ dimension.levelName }}</template>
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
}

@media print {
  .evaluation-result {
    &__dimension {
      break-inside: avoid;
    }

    // 浏览器默认不打印背景色，得分条需要保留
    &__track,
    &__bar {
      print-color-adjust: exact;
    }
  }
}
</style>
