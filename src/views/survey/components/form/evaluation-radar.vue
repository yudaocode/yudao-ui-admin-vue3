<!-- 维度得分率雷达图，由测评结果异步加载 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import { Echart } from '@/components/echart'
import { renderChartImage } from '@/views/survey/utils/chart-image'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

defineOptions({ name: 'SurveyEvaluationRadar' })

const props = defineProps<{
  color: string // 主色
  dimensions: { name: string; rate: number }[] // 维度与得分率，得分率为 0 至 100
}>()

const t = useSurveyText()

const options = computed<EChartsOption>(() => ({
  color: [props.color],
  tooltip: { confine: true },
  radar: {
    radius: '62%',
    indicator: props.dimensions.map((item) => ({ name: item.name, min: 0, max: 100 })),
    axisName: { color: '#6b7280', width: 80, overflow: 'break' }
  },
  series: [
    {
      type: 'radar',
      areaStyle: { opacity: 0.15 },
      data: [{ name: t('scoreRate'), value: props.dimensions.map((item) => item.rate) }]
    }
  ]
}))
// 提前生成打印用的静态图，打印时不等待画布重绘
const printImage = computed(() => renderChartImage(options.value, 560, 300))
</script>

<template>
  <div>
    <div class="evaluation-radar__chart">
      <Echart :options="options" :height="280" theme="default" />
    </div>
    <img class="evaluation-radar__image" :src="printImage" :alt="t('scoreRadar')" />
  </div>
</template>

<style lang="scss" scoped>
.evaluation-radar {
  &__image {
    display: none;
    width: 560px; // 图片为 2 倍像素，按原尺寸显示
    max-width: 100%;
    margin: 0 auto;
  }
}

@media print {
  .evaluation-radar {
    // 只收起高度，不用 display: none，避免图表按 0 宽度重绘
    &__chart {
      height: 0;
      overflow: hidden;
    }

    &__image {
      display: block;
      break-inside: avoid;
    }
  }
}
</style>
