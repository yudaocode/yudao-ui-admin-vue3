<!-- 按单元格填写的矩阵：填空、数值、下拉、组合，以及可增减行的自增矩阵 -->
<script lang="ts" setup>
import type { SurveyAxis } from '@/api/survey/types'

import type { SurveyWidgetProps } from '../types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { asMap, isEmptyValue, readKey } from '../../schema'
import { useRenderContext } from '../context'
import { useDynamicRows } from '../controls/dynamic-rows'
import MatrixCell from './matrix-cell.vue'

defineOptions({ name: 'SurveyMatrixCells' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const t = useSurveyText()
const { compact, renderLabel } = useRenderContext()
const {
  rows: dynamicRows,
  canAdd,
  canRemove,
  addRow,
  removeRow,
  updateRow
} = useDynamicRows(() => props.question, modelValue)

const isDynamic = computed(() => props.question.type === SurveyQuestionTypeEnum.MATRIX_AUTO)
const cols = computed(() => props.question.cols ?? [])
/** 展示行；动态行以「#序号」为行 Key，与校验错误保持一致 */
const displayRows = computed(() =>
  isDynamic.value
    ? dynamicRows.value.map((_, index) => ({
        key: `#${index + 1}`,
        label: t('rowNumber', { index: index + 1 }),
        required: false
      }))
    : (props.rows ?? props.question.rows ?? []).map((row) => ({
        key: row.key,
        label: renderLabel(row.label),
        required: !!row.required && !props.question.required
      }))
)

/** 获取一行的数据 */
function getRow(rowKey: string, index: number): Record<string, any> {
  return asMap(
    isDynamic.value ? dynamicRows.value[index] : readKey(asMap(modelValue.value), rowKey)
  )
}

/** 单元格是否有错误 */
function isInvalid(rowKey: string, col: SurveyAxis): boolean {
  return !!props.errors?.some(
    (error) => error.rowKey === rowKey && (!error.columnKey || error.columnKey === col.key)
  )
}

/** 更新单元格 */
function handleChange(rowKey: string, index: number, col: SurveyAxis, value: unknown) {
  const row = { ...getRow(rowKey, index) }
  if (value === undefined) {
    delete row[col.key]
  } else {
    row[col.key] = value
  }
  if (isDynamic.value) {
    updateRow(index, row)
    return
  }
  const data = { ...asMap(modelValue.value) }
  if (isEmptyValue(row)) {
    delete data[rowKey]
  } else {
    data[rowKey] = row
  }
  modelValue.value = isEmptyValue(data) ? undefined : data
}
</script>

<template>
  <div>
    <div v-if="readonly && isDynamic && dynamicRows.length === 0" class="matrix-cells__empty">
      {{ t('unanswered') }}
    </div>
    <div v-else-if="compact" class="matrix-cells__cards">
      <div v-for="(row, index) in displayRows" :key="row.key" class="matrix-cells__card">
        <div class="matrix-cells__title">
          <span>
            {{ row.label }}
            <span v-if="row.required" class="matrix-cells__required">*</span>
          </span>
          <button
            v-if="isDynamic && !readonly"
            type="button"
            class="matrix-cells__remove"
            :disabled="disabled || !canRemove"
            :aria-label="t('removeItem', { name: row.label })"
            @click="removeRow(index)"
          >
            {{ t('remove') }}
          </button>
        </div>
        <div v-for="col in cols" :key="col.key" class="matrix-cells__field">
          <div class="matrix-cells__label">
            {{ renderLabel(col.label) }}
            <span v-if="col.required" class="matrix-cells__required">*</span>
          </div>
          <MatrixCell
            :model-value="readKey(getRow(row.key, index), col.key)"
            :question="question"
            :col="col"
            :disabled="disabled"
            :readonly="readonly"
            :invalid="isInvalid(row.key, col)"
            :label="`${row.label}${t('comma')}${renderLabel(col.label)}`"
            @update:model-value="handleChange(row.key, index, col, $event)"
          />
        </div>
      </div>
    </div>
    <div v-else class="matrix-cells__scroll">
      <table class="matrix-cells__table" :aria-labelledby="labelId">
        <thead>
          <tr>
            <th></th>
            <th v-for="col in cols" :key="col.key" scope="col">
              {{ renderLabel(col.label) }}
              <span v-if="col.required" class="matrix-cells__required">*</span>
            </th>
            <th v-if="isDynamic && !readonly" class="matrix-cells__action">{{ t('action') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in displayRows" :key="row.key">
            <th scope="row">
              {{ row.label }}
              <span v-if="row.required" class="matrix-cells__required">*</span>
            </th>
            <td v-for="col in cols" :key="col.key">
              <MatrixCell
                :model-value="readKey(getRow(row.key, index), col.key)"
                :question="question"
                :col="col"
                :disabled="disabled"
                :readonly="readonly"
                :invalid="isInvalid(row.key, col)"
                :label="`${row.label}${t('comma')}${renderLabel(col.label)}`"
                @update:model-value="handleChange(row.key, index, col, $event)"
              />
            </td>
            <td v-if="isDynamic && !readonly" class="matrix-cells__action">
              <button
                type="button"
                class="matrix-cells__remove"
                :disabled="disabled || !canRemove"
                :aria-label="t('removeItem', { name: row.label })"
                @click="removeRow(index)"
              >
                {{ t('remove') }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <button
      v-if="isDynamic && !readonly"
      type="button"
      class="matrix-cells__add"
      :disabled="disabled || !canAdd"
      @click="addRow"
    >
      {{ canAdd ? t('addRow') : t('maxRowsReached') }}
    </button>
  </div>
</template>

<style lang="scss" scoped>
.matrix-cells {
  &__empty {
    color: var(--survey-text-secondary);
  }

  &__cards {
    display: grid;
    gap: 12px;
  }

  &__card {
    display: grid;
    padding: 12px;
    border: 1px solid var(--survey-border);
    border-radius: 6px;
    gap: 12px;
  }

  &__title {
    display: flex;
    font-weight: 500;
    justify-content: space-between;
    align-items: center;
  }

  &__label {
    margin-bottom: 4px;
    font-size: 13px;
    color: var(--survey-text-secondary);
  }

  &__required {
    color: var(--el-color-danger);
  }

  &__scroll {
    overflow-x: auto;
  }

  &__table {
    width: 100%;
    border-collapse: collapse;

    th,
    td {
      min-width: 140px;
      padding: 8px;
      font-weight: 400;
      text-align: left;
      border-bottom: 1px solid var(--survey-border);
    }

    thead th {
      color: var(--survey-text-secondary);
    }

    th:first-child {
      min-width: 72px;
    }

    .matrix-cells__action {
      width: 56px;
      min-width: 56px;
    }
  }

  &__remove {
    min-height: 32px;
    padding: 0 4px;
    color: var(--el-color-danger);
    cursor: pointer;
    background: transparent;
    border: 0;

    &:disabled {
      cursor: not-allowed;
      opacity: 0.4;
    }
  }

  &__add {
    width: 100%;
    height: 44px;
    margin-top: 12px;
    font-size: 14px;
    color: var(--survey-primary);
    cursor: pointer;
    background: transparent;
    border: 1px dashed var(--survey-border);
    border-radius: 6px;

    &:disabled {
      color: var(--survey-text-secondary);
      cursor: not-allowed;
    }
  }
}
</style>
