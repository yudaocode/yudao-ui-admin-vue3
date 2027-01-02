<!-- 赋值规则写入的值：按目标题的题型渲染选项勾选器、判断开关、数字框与文本框 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  asKeys,
  getNumberRule,
  isChoiceType,
  isMultiChoice,
  SURVEY_NUMBER_TYPES,
  toText
} from '@/views/survey/components/schema'

defineOptions({ name: 'SurveyDesignerLogicSetValue' })

const props = defineProps<{
  question: SurveyQuestion // 目标题
}>()

const modelValue = defineModel<any>() // 选择题为 { keys }，判断题为布尔，数值题为数值，其余为文本

const isBoolean = computed(() => props.question.type === SurveyQuestionTypeEnum.BOOLEAN)
const isChoice = computed(() => isChoiceType(props.question.type))
const multiple = computed(() => isMultiChoice(props.question))
const keys = computed(() => asKeys(modelValue.value?.keys))
const options = computed(() =>
  (props.question.options ?? []).map((option) => ({
    value: option.key,
    label: toPlainText(option.label) || '未命名'
  }))
)
const numberStep = computed(() => getNumberRule(props.question).step ?? 1)

/** 修改选中的选项，按选项顺序保存 */
function handleKeys(selected: string[]) {
  modelValue.value = {
    keys: options.value.map((option) => option.value).filter((key) => selected.includes(key))
  }
}
</script>

<template>
  <ElSwitch
    v-if="isBoolean"
    v-model="modelValue"
    :active-text="options[0]?.label"
    :inactive-text="options[1]?.label"
  />
  <ElScrollbar v-else-if="isChoice" max-height="200px" class="w-full">
    <ElCheckboxGroup
      v-if="multiple"
      :model-value="keys"
      @update:model-value="(selected) => handleKeys(asKeys(selected))"
    >
      <ElCheckbox v-for="item in options" :key="item.value" :value="item.value">
        {{ item.label }}
      </ElCheckbox>
    </ElCheckboxGroup>
    <ElRadioGroup
      v-else
      :model-value="keys[0]"
      @update:model-value="(selected) => handleKeys([String(selected)])"
    >
      <ElRadio v-for="item in options" :key="item.value" :value="item.value">
        {{ item.label }}
      </ElRadio>
    </ElRadioGroup>
  </ElScrollbar>
  <!-- 不限制范围，避免组件静默改写已保存的值；超出范围时由问卷检查提示 -->
  <ElInputNumber
    v-else-if="SURVEY_NUMBER_TYPES.includes(question.type)"
    :model-value="modelValue ?? null"
    :step="numberStep"
    :value-on-clear="null"
    controls-position="right"
    placeholder="请输入数值"
    class="!w-200px"
    @update:model-value="(value) => (modelValue = value ?? undefined)"
  />
  <ElInput
    v-else
    :model-value="toText(modelValue)"
    :type="question.type === SurveyQuestionTypeEnum.INPUT_TEXTAREA ? 'textarea' : 'text'"
    :autosize="{ minRows: 2, maxRows: 6 }"
    placeholder="请输入要写入的文本"
    @update:model-value="(value) => (modelValue = value || undefined)"
  />
</template>
