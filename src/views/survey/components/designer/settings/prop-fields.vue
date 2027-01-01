<!-- 题型属性：按声明渲染控件 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'
import type { DatePickerType } from 'element-plus'

import type { PropField } from '../utils'

import { isNumber, roundNumber } from '@/utils'
import { SurveyDateGranularityEnum, SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  asKeys,
  convertSurveyDate,
  getDateFormat,
  getDateGranularity,
  SURVEY_IMAGE_EXTENSIONS,
  toText
} from '@/views/survey/components/schema'

import { useDesigner } from '../composables/use-designer'
import { FILE_EXTENSIONS, normalizeExtensions, patchObject, QUESTION_PROP_FIELDS } from '../utils'
import ColorPresets from './color-presets.vue'
import DefaultValue from './default-value.vue'
import PatternField from './pattern-field.vue'

defineOptions({ name: 'SurveyDesignerPropFields' })

const props = defineProps<{
  question: SurveyQuestion // 题目或子题
  child?: boolean // 是否为子题
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion, input?: boolean] }>()

const { anonymous } = useDesigner()

const fields = computed(() =>
  (QUESTION_PROP_FIELDS[props.question.type] ?? []).filter(
    (field) => (!props.child || !field.topLevelOnly) && (field.visible?.(props.question) ?? true)
  )
)
const extensions = computed(() =>
  props.question.props?.uploadKind === 'image' ? SURVEY_IMAGE_EXTENSIONS : FILE_EXTENSIONS
)

const granularity = computed(() =>
  props.question.type === SurveyQuestionTypeEnum.DATE
    ? getDateGranularity(props.question)
    : SurveyDateGranularityEnum.DATE
) // 日期属性的粒度，只有日期题可以调整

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

/** 修改属性，清空时移除；有关联的属性一并调整 */
function handleChange(name: string, value: unknown, input = false) {
  const patch: Record<string, unknown> = {
    [name]: value === null || value === '' ? undefined : value
  }
  if (name === 'uploadKind') {
    // 图片与文件的扩展名不通用
    patch.accept = []
  } else if (name === 'granularity') {
    // 范围与默认值换成新粒度的写法，最大值取该时段的最后一刻
    const { min, max, defaultValue } = props.question.props ?? {}
    patch.min = convertSurveyDate(toText(min), String(value))
    patch.max = convertSurveyDate(toText(max), String(value), true)
    patch.defaultValue = convertSurveyDate(toText(defaultValue), String(value))
  } else if (name === 'defaultNow' && value === true) {
    // 当前时间与固定的默认值只能二选一
    patch.defaultValue = undefined
  } else if (name === 'multiple' && value !== true) {
    // 选择数只用于多选
    patch.minSelect = undefined
    patch.maxSelect = undefined
  }
  handlePatch(patch, input)
}

/** 同时修改多个属性，值为 undefined 的移除 */
function handlePatch(patch: Record<string, unknown>, input = false) {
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
      <ElSelect
        v-else-if="field.control === 'select'"
        :model-value="getValue(field)"
        :clearable="field.defaultValue === undefined"
        :placeholder="field.placeholder"
        class="!w-full"
        @change="(value) => handleChange(field.name, value)"
      >
        <ElOption
          v-for="item in field.options"
          :key="item.label"
          :label="item.label"
          :value="item.value ?? ''"
        />
      </ElSelect>
      <PatternField
        v-else-if="field.control === 'pattern'"
        :model-value="toText(getValue(field))"
        :placeholder="field.placeholder"
        :maxlength="field.maxLength"
        @change="handlePatch"
      />
      <ColorPresets
        v-else-if="field.control === 'colors'"
        :colors="asKeys(getValue(field))"
        @change="(colors) => handleChange(field.name, colors)"
      />
      <DefaultValue
        v-else-if="field.control === 'default'"
        :question="question"
        @change="(value, input) => handleChange(field.name, value, input)"
      />
      <ElDatePicker
        v-else-if="field.control === 'date'"
        :key="granularity"
        :model-value="getValue(field)"
        :type="granularity as DatePickerType"
        :value-format="getDateFormat(granularity)"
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
