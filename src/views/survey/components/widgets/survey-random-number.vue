<!-- 随机编号：提交后由服务端生成，不可填写 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { SurveyRandomNumberRuleEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { getIntProp, getProp, SURVEY_RANDOM_NUMBER_LENGTH, toText } from '../schema'

defineOptions({ name: 'SurveyRandomNumber' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const SAMPLE_DIGITS = '482910573826' // 示例编号的随机部分，按设置的位数截取
const SAMPLE_ALNUM = 'K7M2QX9D4R8T'

const t = useSurveyText()

const text = computed(() => toText(modelValue.value))
const sample = computed(() => {
  const ruleType = getProp(props.question, 'ruleType') ?? SurveyRandomNumberRuleEnum.DATE_RANDOM
  const { min, max, default: defaultLength } = SURVEY_RANDOM_NUMBER_LENGTH
  const length = Math.max(min, Math.min(max, getIntProp(props.question, 'length', defaultLength)))
  const date =
    ruleType === SurveyRandomNumberRuleEnum.DATE_RANDOM
      ? `${formatDate(new Date(), 'YYYYMMDD')}-`
      : ''
  const chars = ruleType === SurveyRandomNumberRuleEnum.RANDOM_ALNUM ? SAMPLE_ALNUM : SAMPLE_DIGITS
  return toText(getProp(props.question, 'prefix')) + date + chars.slice(0, length)
})
</script>

<template>
  <span v-if="text" class="text-18px font-600 tabular-nums">{{ text }}</span>
  <span v-else-if="readonly" class="text-[var(--survey-text-secondary)]">{{
    t('randomNumberEmpty')
  }}</span>
  <div
    v-else
    class="flex items-center gap-8px border border-[var(--survey-border)] rounded-6px border-dashed px-12px py-10px text-[var(--survey-text-secondary)]"
  >
    <Icon icon="ep:key" class="flex-none" />
    <span class="min-w-0 [overflow-wrap:anywhere]">
      {{ t('randomNumberTip') }}<span class="tabular-nums">{{ sample }}</span>
    </span>
  </div>
</template>
