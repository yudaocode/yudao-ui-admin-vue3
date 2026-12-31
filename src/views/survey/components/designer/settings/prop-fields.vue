<!-- 题型属性：按声明渲染控件 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import type { PropField } from '../utils'

import { isNumber, roundNumber } from '@/utils'
import { SURVEY_IMAGE_EXTENSIONS } from '@/views/survey/components/schema'

import { useDesigner } from '../composables/use-designer'
import { FILE_EXTENSIONS, normalizeExtensions, patchObject, QUESTION_PROP_FIELDS } from '../utils'

defineOptions({ name: 'SurveyDesignerPropFields' })

const props = defineProps<{
  question: SurveyQuestion // 题目或子题
  child?: boolean // 是否为子题
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion, input?: boolean] }>()

const { anonymous } = useDesigner()

const fields = computed(() =>
  (QUESTION_PROP_FIELDS[props.question.type] ?? []).filter(
    (field) => !props.child || !field.topLevelOnly
  )
)
const extensions = computed(() =>
  props.question.props?.uploadKind === 'image' ? SURVEY_IMAGE_EXTENSIONS : FILE_EXTENSIONS
)

/** 获取当前生效的值 */
function getValue(field: PropField) {
  return props.question.props?.[field.name] ?? field.defaultValue
}

/** 是否因问卷匿名而不能开启；已开启的仍可关闭 */
function isAnonymousLocked(field: PropField): boolean {
  return !!field.nonAnonymousOnly && anonymous.value && getValue(field) !== true
}

/** 修改文本属性，移除不允许的字符 */
function handleText(field: PropField, value: string) {
  const text = field.excludePattern ? value.replace(field.excludePattern, '') : value
  handleChange(field.name, text, true)
}

/** 修改数值属性，超出的小数位四舍五入 */
function handleNumber(field: PropField, value: number | null | undefined) {
  const number = isNumber(value) ? roundNumber(value, field.precision ?? 0) : undefined
  handleChange(field.name, number, true)
}

/** 修改属性，清空时移除 */
function handleChange(name: string, value: unknown, input = false) {
  const patch: Record<string, unknown> = {
    [name]: value === null || value === '' ? undefined : value
  }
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
      <template v-if="field.tip" #label>
        <Tooltip :title="field.label" :message="field.tip" />
      </template>
      <ElInput
        v-if="field.control === 'text'"
        :model-value="getValue(field)"
        :placeholder="field.placeholder"
        :maxlength="field.maxLength ?? 100"
        @update:model-value="(value) => handleText(field, value)"
      />
      <ElInputNumber
        v-else-if="field.control === 'number'"
        :model-value="getValue(field) ?? null"
        :min="field.min"
        :max="field.max"
        :precision="field.precision === 0 ? 0 : undefined"
        :value-on-clear="isNumber(field.defaultValue) ? field.defaultValue : null"
        controls-position="right"
        placeholder="不限"
        class="!w-full"
        @change="(value) => handleNumber(field, value)"
      />
      <template v-else-if="field.control === 'switch'">
        <ElSwitch
          :model-value="getValue(field) === true"
          :disabled="isAnonymousLocked(field)"
          @change="(value) => handleChange(field.name, value)"
        />
        <div
          v-if="field.nonAnonymousOnly && anonymous"
          class="w-full text-12px text-[var(--el-text-color-secondary)] leading-20px"
        >
          匿名问卷不支持在作答页公开实时票数
        </div>
      </template>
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
    </ElFormItem>
  </div>
</template>
