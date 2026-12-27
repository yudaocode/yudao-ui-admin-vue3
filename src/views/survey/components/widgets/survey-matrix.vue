<!-- 矩阵题，共 10 种，按填写方式分给三个子组件 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'

import MatrixCells from './matrix/matrix-cells.vue'
import MatrixChoice from './matrix/matrix-choice.vue'
import MatrixScore from './matrix/matrix-score.vue'

defineOptions({ name: 'SurveyMatrix' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const component = computed(() => {
  switch (props.question.type) {
    case SurveyQuestionTypeEnum.MATRIX_RADIO:
    case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
      return MatrixChoice
    case SurveyQuestionTypeEnum.MATRIX_SCALE:
    case SurveyQuestionTypeEnum.MATRIX_RATE:
    case SurveyQuestionTypeEnum.MATRIX_SLIDER:
      return MatrixScore
    default:
      return MatrixCells
  }
})
</script>

<template>
  <component :is="component" v-bind="props" v-model="modelValue" />
</template>
