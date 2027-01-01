<!-- 逻辑条件：题目、行列、操作符与比较值 -->
<script lang="ts" setup>
import type { CascaderOption, DatePickerType } from 'element-plus'

import type { SurveyLogicCondition, SurveyOption, SurveyQuestion } from '@/api/survey/types'

import { isNumber, parseNumber, toPlainText } from '@/utils'
import {
  SurveyCellTypeEnum,
  SurveyDateGranularityEnum,
  SurveyLogicOperatorEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import {
  asKeys,
  findByKey,
  getCellType,
  getDateFormat,
  getDateGranularity,
  getLogicOperators,
  isFixedMatrixType,
  isSurveyDate,
  SURVEY_MATRIX_CHOICE_TYPES,
  SURVEY_MULTI_CHOICE_TYPES,
  toText
} from '@/views/survey/components/schema'

import { useAreas } from '../composables/use-areas'
import { useDesigner } from '../composables/use-designer'
import {
  getConditionOptions,
  getOperatorLabel,
  isAnswerOperator,
  isKeyCondition,
  isMultipleOperator,
  patchObject
} from '../utils'

defineOptions({ name: 'SurveyDesignerLogicCondition' })

const props = defineProps<{
  condition: SurveyLogicCondition // 条件
  questions: SurveyQuestion[] // 可作为条件的题目
  isDisabled: (key: string) => boolean // 题目位置是否不允许
}>()

const emit = defineEmits<{ change: [condition: SurveyLogicCondition]; remove: [] }>()

const { labels, questionMap } = useDesigner()
const { areaTree, loadAreas } = useAreas()

const areaOptions = computed(() => areaTree.value as CascaderOption[])
const areaProps = computed(() => ({ ...cascaderProps.value, value: 'id', label: 'name' }))
const cascaderOptions = computed(() => toCascaderOptions(question.value?.options))
const cascaderProps = computed(() => ({
  multiple: multiple.value,
  checkStrictly: true,
  emitPath: false
}))
const question = computed(() => questionMap.value.get(props.condition.questionKey))
const rows = computed(() =>
  question.value && isFixedMatrixType(question.value.type) ? (question.value.rows ?? []) : []
)
const subItems = computed(() => getSubItems(question.value))
const operators = computed(() =>
  question.value
    ? getLogicOperators(question.value, props.condition.rowKey, props.condition.colKey)
    : []
)
const multiple = computed(() => isMultipleValue(question.value, props.condition))
const control = computed(() => {
  const { op, colKey } = props.condition
  const { value } = question
  if (!value || isAnswerOperator(op)) {
    return undefined
  }
  if (
    value.type === SurveyQuestionTypeEnum.ADDRESS ||
    value.type === SurveyQuestionTypeEnum.CASCADER
  ) {
    return value.type
  }
  if (isKeyCondition(value, colKey)) {
    return 'option'
  }
  const col = findByKey(value.cols, colKey)
  if (value.type === SurveyQuestionTypeEnum.TIME) {
    return 'time'
  }
  if (
    value.type === SurveyQuestionTypeEnum.DATE ||
    value.type === SurveyQuestionTypeEnum.DATE_RANGE ||
    (col && getCellType(value, col) === SurveyCellTypeEnum.DATE)
  ) {
    return 'date'
  }
  return operators.value.includes(SurveyLogicOperatorEnum.GT) ? 'number' : 'text'
}) // 比较值的输入控件
const granularity = computed(() =>
  question.value?.type === SurveyQuestionTypeEnum.DATE
    ? getDateGranularity(question.value)
    : SurveyDateGranularityEnum.DATE
) // 比较日期的粒度
const isDateTime = computed(() => granularity.value === SurveyDateGranularityEnum.DATETIME)
const textsPlaceholder = computed(() => {
  if (control.value === 'date') {
    return '输入时间后回车，例如 2026-01-31 09:30:00'
  }
  return control.value === 'time' ? '输入时间后回车，例如 09:30' : '输入后回车，可填多个'
}) // 手动输入多个比较值的提示
const values = computed<unknown[]>(() => {
  const { value } = props.condition
  return Array.isArray(value) ? value : [value]
})
const numberValues = computed(() => values.value as (number | undefined)[]) // 数字题的比较值
const textValues = computed(() => values.value as (string | undefined)[]) // 日期、时间题的比较值
const optionItems = computed(() =>
  question.value ? getConditionOptions(question.value, props.condition.colKey) : []
)

/** 获取第二级对象：矩阵的列、填空项、排序与比重的选项 */
function getSubItems(value?: SurveyQuestion): { key: string; label: string }[] {
  if (!value) {
    return []
  }
  if (isFixedMatrixType(value.type)) {
    // 矩阵单选、多选的列是比较值，不是条件对象
    return SURVEY_MATRIX_CHOICE_TYPES.includes(value.type) ? [] : (value.cols ?? [])
  }
  return (
    value.blanks ??
    (value.type === SurveyQuestionTypeEnum.PROPORTION || value.type === SurveyQuestionTypeEnum.SORT
      ? value.options
      : []) ??
    []
  )
}

/** 比较值是否为数组；多选题的「恰好选择」也需要选择多项 */
function isMultipleValue(value: SurveyQuestion | undefined, condition: SurveyLogicCondition) {
  if (isMultipleOperator(condition.op)) {
    return true
  }
  if (
    !value ||
    (condition.op !== SurveyLogicOperatorEnum.EQ && condition.op !== SurveyLogicOperatorEnum.NE)
  ) {
    return false
  }
  const col = findByKey(value.cols, condition.colKey)
  return (
    SURVEY_MULTI_CHOICE_TYPES.includes(value.type) ||
    value.type === SurveyQuestionTypeEnum.MATRIX_CHECKBOX ||
    (!!col && getCellType(value, col) === SurveyCellTypeEnum.CHECKBOX)
  )
}

/** 切换题目，默认取第一行、第一列 */
function handleQuestionChange(key: string) {
  const value = questionMap.value.get(key)
  if (!value) {
    return
  }
  const next: SurveyLogicCondition = { questionKey: key, op: SurveyLogicOperatorEnum.ANSWERED }
  const isMatrix = isFixedMatrixType(value.type)
  if (isMatrix && value.rows?.length) {
    next.rowKey = value.rows[0].key
  }
  const [first] = getSubItems(value)
  if (first) {
    next.colKey = first.key
  }
  next.op = getDefaultOperator(value, next)
  emit('change', next)
}

/** 获取默认操作符：选项类用「选中任意一项」，其余取第一个 */
function getDefaultOperator(value: SurveyQuestion, condition: SurveyLogicCondition) {
  const { rowKey, colKey } = condition
  const list = getLogicOperators(value, rowKey, colKey)
  return isKeyCondition(value, colKey) && list.includes(SurveyLogicOperatorEnum.IN)
    ? SurveyLogicOperatorEnum.IN
    : list[0]
}

/** 切换行、列；比较值的含义可能变化，重新填写 */
function handleAxisChange(patch: Pick<SurveyLogicCondition, 'colKey' | 'rowKey'>) {
  const next = patchObject(props.condition, { ...patch, value: undefined })
  if (question.value) {
    const list = getLogicOperators(question.value, next.rowKey, next.colKey)
    next.op = list.includes(next.op) ? next.op : getDefaultOperator(question.value, next)
  }
  emit('change', next)
}

/** 切换行；不限定行时按整题判断，不能再限定列 */
function handleRowChange(rowKey: string) {
  handleAxisChange(rowKey ? { rowKey } : { rowKey: undefined, colKey: undefined })
}

/** 切换操作符，尽量沿用已填写的比较值 */
function handleOperatorChange(op: string) {
  const next = { ...props.condition, op }
  const kept = values.value.filter((value) => toText(value) !== '')
  if (isAnswerOperator(op)) {
    delete next.value
  } else if (op === SurveyLogicOperatorEnum.BETWEEN) {
    next.value = [kept[0], kept[1]]
  } else {
    next.value = isMultipleValue(question.value, next) ? kept : kept[0]
  }
  emit('change', next)
}

/** 修改比较值 */
function handleValue(value: unknown) {
  emit('change', { ...props.condition, value })
}

/** 修改区间的一端 */
function handleRange(index: number, value?: number | string) {
  handleValue(index === 0 ? [value, values.value[1]] : [values.value[0], value])
}

/** 修改多个手动输入的值，忽略格式不符的内容 */
function handleTexts(items: unknown[]) {
  const texts = asKeys(items).map((item) => item.trim())
  if (control.value === 'number') {
    // 转为数字后再去重，如 1 与 1.0
    handleValue([...new Set(texts.map(parseNumber).filter(isNumber))])
  } else if (control.value === 'time') {
    handleValue(texts.filter((item) => /^([01]\d|2[0-3]):[0-5]\d$/.test(item)))
  } else if (control.value === 'date') {
    handleValue(texts.filter((item) => isSurveyDate(item, granularity.value)))
  } else {
    handleValue(texts.filter((item) => !!item))
  }
}

/** 级联选项转为选择器数据，文案去掉排版 */
function toCascaderOptions(options?: SurveyOption[]): CascaderOption[] {
  return (options ?? []).map(({ key, label, children }) => ({
    value: key,
    label: toPlainText(label),
    children: children?.length ? toCascaderOptions(children) : undefined
  }))
}

/** 行政码在数据中为数字，在答案与条件中为文本 */
function handleAddress(value: unknown) {
  handleValue(Array.isArray(value) ? value.map(String) : value ? String(value) : undefined)
}

/** 条件题为省市区时，加载地区 */
watch(
  () => question.value?.type,
  (type) => {
    if (type === SurveyQuestionTypeEnum.ADDRESS) {
      loadAreas()
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="mb-8px flex items-start gap-8px rounded-4px bg-[var(--el-fill-color-light)] p-8px">
    <div class="min-w-0 flex flex-1 flex-wrap gap-8px">
      <ElSelect
        :model-value="condition.questionKey || undefined"
        filterable
        placeholder="选择题目"
        class="!w-240px"
        @change="handleQuestionChange"
      >
        <ElOption
          v-for="item in questions"
          :key="item.key"
          :label="labels.get(item.key)"
          :value="item.key"
          :disabled="isDisabled(item.key)"
        />
      </ElSelect>
      <ElSelect
        v-if="rows.length > 0"
        :model-value="condition.rowKey ?? ''"
        aria-label="行"
        :empty-values="[undefined, null]"
        class="!w-140px"
        @change="handleRowChange"
      >
        <ElOption label="整题（不限行）" value="" />
        <ElOption
          v-for="row in rows"
          :key="row.key"
          :label="toPlainText(row.label)"
          :value="row.key"
        />
      </ElSelect>
      <ElSelect
        v-if="subItems.length > 0 && (rows.length === 0 || condition.rowKey)"
        :model-value="condition.colKey ?? ''"
        aria-label="列或填空项"
        :empty-values="[undefined, null]"
        class="!w-140px"
        @change="(value) => handleAxisChange({ colKey: value || undefined })"
      >
        <ElOption label="整题" value="" />
        <ElOption
          v-for="item in subItems"
          :key="item.key"
          :label="toPlainText(item.label) || '未命名'"
          :value="item.key"
        />
      </ElSelect>
      <ElSelect
        v-if="question"
        :model-value="condition.op"
        aria-label="判断方式"
        class="!w-140px"
        @change="handleOperatorChange"
      >
        <ElOption
          v-for="op in operators"
          :key="op"
          :label="getOperatorLabel(op, question, condition.colKey)"
          :value="op"
        />
      </ElSelect>

      <!-- 比较值 -->
      <ElSelect
        v-if="control === 'option'"
        :model-value="multiple ? asKeys(values) : condition.value"
        :multiple="multiple"
        filterable
        placeholder="选择选项"
        class="!w-240px"
        @change="handleValue"
      >
        <ElOption
          v-for="option in optionItems"
          :key="option.key"
          :label="toPlainText(option.label) || '未命名'"
          :value="option.key"
        />
      </ElSelect>
      <ElCascader
        v-else-if="control === 'cascader'"
        :key="`cascader-${multiple}`"
        :model-value="multiple ? asKeys(values) : condition.value"
        :options="cascaderOptions"
        :props="cascaderProps"
        filterable
        placeholder="选择选项"
        class="!w-240px"
        @change="handleValue"
      />
      <ElCascader
        v-else-if="control === 'address'"
        :key="`address-${multiple}`"
        :model-value="multiple ? asKeys(values).map(Number) : Number(condition.value) || undefined"
        :options="areaOptions"
        :props="areaProps"
        filterable
        placeholder="选择地区"
        class="!w-240px"
        @change="handleAddress"
      />
      <template v-else-if="control && condition.op === SurveyLogicOperatorEnum.BETWEEN">
        <div v-for="index in [0, 1]" :key="index" class="flex items-center gap-8px">
          <span v-if="index === 1">至</span>
          <ElInputNumber
            v-if="control === 'number'"
            :model-value="numberValues[index] ?? null"
            :value-on-clear="null"
            controls-position="right"
            class="!w-120px"
            @change="(value) => handleRange(index, value ?? undefined)"
          />
          <ElTimePicker
            v-else-if="control === 'time'"
            :model-value="textValues[index]"
            format="HH:mm"
            value-format="HH:mm"
            class="!w-120px"
            @update:model-value="(value) => handleRange(index, value ?? undefined)"
          />
          <ElDatePicker
            v-else
            :model-value="textValues[index]"
            :type="granularity as DatePickerType"
            :value-format="getDateFormat(granularity)"
            :class="isDateTime ? '!w-200px' : '!w-140px'"
            @update:model-value="(value) => handleRange(index, value ?? undefined)"
          />
        </div>
      </template>
      <ElDatePicker
        v-else-if="control === 'date' && !(multiple && isDateTime)"
        :key="`${granularity}-${multiple}`"
        :model-value="multiple ? asKeys(values) : condition.value"
        :type="(multiple ? `${granularity}s` : granularity) as DatePickerType"
        :value-format="getDateFormat(granularity)"
        placeholder="选择日期"
        class="!w-240px"
        @update:model-value="(value) => handleValue(value ?? undefined)"
      />
      <ElSelect
        v-else-if="control && multiple"
        :model-value="asKeys(values)"
        multiple
        filterable
        allow-create
        default-first-option
        :placeholder="textsPlaceholder"
        no-data-text="输入后按回车添加"
        class="!w-240px"
        @change="handleTexts"
      />
      <ElInputNumber
        v-else-if="control === 'number'"
        :model-value="condition.value ?? null"
        :value-on-clear="null"
        controls-position="right"
        placeholder="输入数字"
        class="!w-160px"
        @change="(value) => handleValue(value ?? undefined)"
      />
      <ElTimePicker
        v-else-if="control === 'time'"
        :model-value="condition.value"
        format="HH:mm"
        value-format="HH:mm"
        placeholder="选择时间"
        class="!w-160px"
        @update:model-value="(value) => handleValue(value ?? undefined)"
      />
      <ElInput
        v-else-if="control === 'text'"
        :model-value="condition.value"
        maxlength="200"
        placeholder="输入内容"
        class="!w-240px"
        @update:model-value="handleValue"
      />
    </div>
    <ElButton link title="删除条件" aria-label="删除条件" @click="emit('remove')">
      <Icon icon="ep:close" />
    </ElButton>
  </div>
</template>
