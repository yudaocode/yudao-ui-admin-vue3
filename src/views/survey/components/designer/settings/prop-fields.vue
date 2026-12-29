<!-- 题型属性：按声明渲染控件 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import type { PropField } from '../utils'

import { isNumber } from '@/utils'

import {
  FILE_EXTENSIONS,
  IMAGE_EXTENSIONS,
  normalizeExtensions,
  patchObject,
  QUESTION_PROP_FIELDS
} from '../utils'

defineOptions({ name: 'SurveyDesignerPropFields' })

const props = defineProps<{
  question: SurveyQuestion // 题目或子题
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion, input?: boolean] }>()

const fields = computed(() =>
  (QUESTION_PROP_FIELDS[props.question.type] ?? []).filter(
    (field) => field.visible?.(props.question) ?? true
  )
)
const extensions = computed(() =>
  props.question.props?.uploadKind === 'image' ? IMAGE_EXTENSIONS : FILE_EXTENSIONS
)

/** 获取当前生效的值 */
function getValue(field: PropField) {
  return props.question.props?.[field.name] ?? field.defaultValue
}

/** 修改数值属性，超出的小数位四舍五入 */
function handleNumber(field: PropField, value: number | null | undefined) {
  const number = isNumber(value) ? Number(value.toFixed(field.precision ?? 0)) : undefined
  handleChange(field.name, number, true)
}

/** 修改属性，清空时移除 */
function handleChange(name: string, value: any, input = false) {
  const patch: Record<string, any> = { [name]: value === null || value === '' ? undefined : value }
  if (name === 'uploadKind') {
    // 图片与文件的扩展名不通用
    patch.accept = []
  }
  emit(
    'change',
    patchObject(props.question, { props: patchObject(props.question.props ?? {}, patch) }),
    input
  )
}
</script>

<template>
  <div>
    <ElFormItem v-for="field in fields" :key="field.name" :label="field.label">
      <div class="w-full">
        <ElInput
          v-if="field.control === 'text'"
          :model-value="getValue(field)"
          :placeholder="field.placeholder"
          maxlength="100"
          @update:model-value="(value) => handleChange(field.name, value, true)"
        />
        <ElInputNumber
          v-else-if="field.control === 'number'"
          :model-value="getValue(field) ?? null"
          :min="field.min"
          :max="field.max"
          :step="field.step"
          :precision="field.precision === 0 ? 0 : undefined"
          :value-on-clear="field.defaultValue ?? null"
          controls-position="right"
          placeholder="不限"
          class="!w-full"
          @change="(value) => handleNumber(field, value)"
        />
        <ElSwitch
          v-else-if="field.control === 'switch'"
          :model-value="getValue(field) === true"
          @change="(value) => handleChange(field.name, value)"
        />
        <ElRadioGroup
          v-else-if="field.control === 'radio'"
          :model-value="getValue(field) ?? ''"
          @change="(value) => handleChange(field.name, value)"
        >
          <ElRadio v-for="item in field.options" :key="item.label" :value="item.value ?? ''">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
        <ElDatePicker
          v-else-if="field.control === 'date'"
          :model-value="getValue(field)"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="不限"
          class="!w-full"
          @update:model-value="(value) => handleChange(field.name, value)"
        />
        <ElTimePicker
          v-else-if="field.control === 'time'"
          :model-value="getValue(field)"
          format="HH:mm"
          value-format="HH:mm"
          placeholder="不限"
          class="!w-full"
          @update:model-value="(value) => handleChange(field.name, value)"
        />
        <ElSelect
          v-else-if="field.control === 'extensions'"
          :model-value="getValue(field) ?? []"
          multiple
          filterable
          allow-create
          default-first-option
          placeholder="不限"
          class="!w-full"
          @change="(value) => handleChange(field.name, normalizeExtensions(value))"
        >
          <ElOption v-for="item in extensions" :key="item" :label="item" :value="item" />
        </ElSelect>
        <div v-if="field.tip" class="text-12px leading-20px text-[var(--el-text-color-secondary)]">
          {{ field.tip }}
        </div>
      </div>
    </ElFormItem>
  </div>
</template>
