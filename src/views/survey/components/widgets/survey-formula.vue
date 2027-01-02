<!-- 公式：根据其它题目自动计算，不可填写 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { getProp, toText } from '../schema'

defineOptions({ name: 'SurveyFormula' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

// 未传入计算结果时展示已存值；计算结果为空表示来源题未答或无法计算，不回退到旧值
const t = useSurveyText()

const text = computed(() => toText(props.formula === undefined ? modelValue.value : props.formula))
const unit = computed(() => toText(getProp(props.question, 'unit')))
</script>

<template>
  <div class="flex items-baseline gap-6px" aria-live="polite">
    <span v-if="text" class="text-18px font-600 tabular-nums">{{ text }}</span>
    <span v-if="text && unit">{{ unit }}</span>
    <span v-if="!text" class="text-[var(--survey-text-secondary)]">
      {{ readonly ? t('formulaEmpty') : t('formulaTip') }}
    </span>
  </div>
</template>
