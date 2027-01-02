<!-- 矩阵单元格：文本、数字、下拉、单选、多选、日期 -->
<script lang="ts" setup>
import type { SurveyAxis, SurveyQuestion } from '@/api/survey/types'

import { SurveyCellTypeEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import {
  asKeys,
  findByKey,
  getCellOptions,
  getCellType,
  SURVEY_CHOICE_CELL_TYPES,
  toText
} from '../../schema'
import { useRenderContext } from '../context'
import DateField from '../controls/date-field.vue'
import NumberField from '../controls/number-field.vue'
import OptionSheet from '../controls/option-sheet.vue'

defineOptions({ name: 'SurveyMatrixCell' })

const props = defineProps<{
  col: SurveyAxis // 矩阵列
  disabled?: boolean // 是否禁用
  invalid?: boolean // 是否标记为错误
  label: string // 无障碍标签
  question: SurveyQuestion // 题目
  readonly?: boolean // 是否只展示文本
}>()

const modelValue = defineModel<any>()

const t = useSurveyText()
const { compact, mode, popupContainer, renderLabel } = useRenderContext()
const groupName = useId()
const sheetVisible = ref(false)

const type = computed(() => getCellType(props.question, props.col))
const options = computed(() =>
  getCellOptions(props.question, props.col).map((option) => ({
    value: option.key,
    label: renderLabel(option.label)
  }))
)
const selectedKeys = computed(() =>
  type.value === SurveyCellTypeEnum.CHECKBOX
    ? asKeys(modelValue.value)
    : asKeys([toText(modelValue.value)])
)
const selectedText = computed(() =>
  selectedKeys.value
    .map((key) => {
      const option = findByKey(getCellOptions(props.question, props.col), key)
      return renderLabel(option?.label) || key
    })
    .join(t('listSeparator'))
)
const isStructure = computed(() => mode.value === 'structure') // 下拉框不能展开，直接列出全部选项
const answerText = computed(() =>
  SURVEY_CHOICE_CELL_TYPES.includes(type.value) ? selectedText.value : toText(modelValue.value)
)

/** 选中或取消选项 */
function handleSelect(key: string) {
  if (type.value !== SurveyCellTypeEnum.CHECKBOX) {
    modelValue.value = key
    return
  }
  const keys = selectedKeys.value.includes(key)
    ? selectedKeys.value.filter((item) => item !== key)
    : [...selectedKeys.value, key]
  modelValue.value = keys.length > 0 ? keys : undefined
}

/** 非必填的单选再次点击已选项时清空 */
function handleClick(key: string) {
  const required = props.question.required || props.col.required
  if (type.value === SurveyCellTypeEnum.RADIO && !required && selectedKeys.value.includes(key)) {
    modelValue.value = undefined
  }
}
</script>

<template>
  <span v-if="readonly">{{ answerText || t('unanswered') }}</span>
  <NumberField
    v-else-if="type === SurveyCellTypeEnum.NUMBER"
    v-model="modelValue"
    :disabled="disabled"
    :invalid="invalid"
    :placeholder="col.placeholder || t('numberShort')"
    :aria-label="label"
  />
  <span v-else-if="isStructure && type === SurveyCellTypeEnum.SELECT">
    {{ options.map((option) => option.label).join(t('listSeparator')) || t('noOptions') }}
  </span>
  <template v-else-if="type === SurveyCellTypeEnum.SELECT">
    <template v-if="compact">
      <button
        type="button"
        class="matrix-cell__trigger"
        :class="{ 'is-empty': !selectedText }"
        :disabled="disabled"
        :aria-label="`${label}${t('comma')}${selectedText || t('selectPlaceholder')}`"
        :aria-invalid="invalid || undefined"
        aria-haspopup="listbox"
        @click="sheetVisible = true"
      >
        <span>{{ selectedText || col.placeholder || t('selectPlaceholder') }}</span>
        <Icon icon="ep:arrow-down" />
      </button>
      <OptionSheet
        v-model="sheetVisible"
        :title="label"
        :options="options"
        :value="selectedKeys"
        @confirm="modelValue = $event[0]"
      />
    </template>
    <ElSelect
      v-else
      class="w-full"
      :model-value="selectedKeys[0]"
      :disabled="disabled"
      :placeholder="col.placeholder || t('selectPlaceholder')"
      :append-to="popupContainer"
      :aria-label="label"
      :aria-invalid="invalid || undefined"
      clearable
      @update:model-value="modelValue = $event || undefined"
    >
      <ElOption
        v-for="option in options"
        :key="option.value"
        :label="option.label"
        :value="option.value"
      />
    </ElSelect>
  </template>
  <div
    v-else-if="type === SurveyCellTypeEnum.RADIO || type === SurveyCellTypeEnum.CHECKBOX"
    class="matrix-cell__options"
    :role="type === SurveyCellTypeEnum.RADIO ? 'radiogroup' : 'group'"
    :aria-label="label"
  >
    <label
      v-for="(option, index) in options"
      :key="option.value"
      class="matrix-cell__option"
      :class="{ 'is-compact': compact }"
    >
      <input
        :type="type"
        :name="groupName"
        :checked="selectedKeys.includes(option.value)"
        :disabled="disabled"
        :aria-invalid="(invalid && index === 0) || undefined"
        @change="handleSelect(option.value)"
        @click="handleClick(option.value)"
      />
      <span>{{ option.label }}</span>
    </label>
  </div>
  <DateField
    v-else-if="type === SurveyCellTypeEnum.DATE"
    v-model="modelValue"
    type="date"
    class="!w-full"
    :disabled="disabled"
    :invalid="invalid"
    :placeholder="col.placeholder"
    :label="label"
  />
  <ElInput
    v-else
    :model-value="toText(modelValue)"
    :disabled="disabled"
    :placeholder="col.placeholder || t('inputPlaceholder')"
    :aria-label="label"
    :aria-invalid="invalid || undefined"
    autocomplete="off"
    @update:model-value="modelValue = $event || undefined"
  />
</template>

<style lang="scss" scoped>
.matrix-cell {
  &__trigger {
    display: flex;
    width: 100%;
    min-height: 44px;
    padding: 8px 12px;
    font-size: 16px;
    color: var(--survey-text);
    text-align: left;
    background: transparent;
    border: 1px solid var(--survey-border);
    border-radius: 6px;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    &.is-empty {
      color: var(--survey-text-secondary);
    }
  }

  &__options {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
  }

  &__option {
    display: inline-flex;
    min-height: 32px;
    cursor: pointer;
    align-items: center;
    gap: 6px;

    &.is-compact {
      min-height: 44px;
    }

    input {
      width: 18px;
      height: 18px;
      margin: 0;
      accent-color: var(--survey-primary);
      flex: none;
    }
  }
}
</style>
