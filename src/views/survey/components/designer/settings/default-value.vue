<!-- 题目默认值：按题型渲染与作答一致的控件；是否符合题目的限制由问卷检查提示 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'
import type { DatePickerType } from 'element-plus'

import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  asKeys,
  getDateFormat,
  getDateGranularity,
  getNumberRule,
  isChoiceType,
  isMultiChoice,
  SURVEY_NUMBER_TYPES,
  toText
} from '@/views/survey/components/schema'

defineOptions({ name: 'SurveyDesignerDefaultValue' })

const props = defineProps<{
  question: SurveyQuestion // 顶层题目
}>()

const emit = defineEmits<{ change: [value: unknown, input?: boolean] }>()

const type = computed(() => props.question.type)
const value = computed(() => props.question.props?.defaultValue)
const isChoice = computed(() => isChoiceType(type.value))
const multiple = computed(() => isMultiChoice(props.question))
const keys = computed(() => asKeys(Array.isArray(value.value) ? value.value : [value.value]))
const granularity = computed(() => getDateGranularity(props.question))
const numberStep = computed(() => getNumberRule(props.question).step ?? 1)

/** 修改默认选项，没有选中时移除 */
function handleOption(selected?: string | string[]) {
  emit('change', selected?.length ? selected : undefined)
}
</script>

<template>
  <ElSelect
    v-if="isChoice"
    :key="`option-${multiple}`"
    :model-value="multiple ? keys : keys[0]"
    :multiple="multiple"
    clearable
    filterable
    placeholder="不设置"
    class="!w-full"
    @change="handleOption"
  >
    <ElOption
      v-for="option in question.options ?? []"
      :key="option.key"
      :label="toPlainText(option.label) || '未命名'"
      :value="option.key"
    />
  </ElSelect>
  <!-- 不限制范围，避免组件静默改写已保存的值；超出范围时由问卷检查提示 -->
  <ElInputNumber
    v-else-if="SURVEY_NUMBER_TYPES.includes(type)"
    :model-value="value ?? null"
    :step="numberStep"
    :value-on-clear="null"
    controls-position="right"
    placeholder="不设置"
    class="!w-full"
    @change="(number) => emit('change', number ?? undefined, true)"
  />
  <ElDatePicker
    v-else-if="type === SurveyQuestionTypeEnum.DATE"
    :key="granularity"
    :model-value="value"
    :type="granularity as DatePickerType"
    :value-format="getDateFormat(granularity)"
    placeholder="不设置"
    class="!w-full"
    @update:model-value="(date) => emit('change', date)"
  />
  <ElTimePicker
    v-else-if="type === SurveyQuestionTypeEnum.TIME"
    :model-value="value"
    format="HH:mm"
    value-format="HH:mm"
    placeholder="不设置"
    class="!w-full"
    @update:model-value="(time) => emit('change', time)"
  />
  <ElColorPicker
    v-else-if="type === SurveyQuestionTypeEnum.COLOR"
    :model-value="toText(value)"
    :predefine="asKeys(question.props?.presets)"
    color-format="hex"
    aria-label="默认颜色"
    @change="(color) => emit('change', color?.toUpperCase())"
  />
  <ElInput
    v-else
    :model-value="toText(value)"
    :type="type === SurveyQuestionTypeEnum.INPUT_TEXTAREA ? 'textarea' : 'text'"
    :autosize="{ minRows: 2, maxRows: 6 }"
    placeholder="不设置"
    @update:model-value="(text) => emit('change', text, true)"
  />
</template>
