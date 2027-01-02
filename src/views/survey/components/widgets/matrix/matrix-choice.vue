<!-- 矩阵单选、矩阵多选：宽屏为表格，窄屏每行一张卡片 -->
<script lang="ts" setup>
import type { SurveyAxis } from '@/api/survey/types'

import type { SurveyWidgetProps } from '../types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { asKeys, asMap, buildSlotItemKey, findByKey, readKey, toText } from '../../schema'
import { getSlotTip, isSlotUnavailable, useRenderContext } from '../context'

defineOptions({ name: 'SurveyMatrixChoice' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const t = useSurveyText()
const context = useRenderContext()
const { compact, renderLabel } = context
const groupName = useId()

const multiple = computed(() => props.question.type === SurveyQuestionTypeEnum.MATRIX_CHECKBOX)
const rows = computed(() => props.rows ?? props.question.rows ?? [])
const cols = computed(() => props.question.cols ?? [])

/** 获取一行已选的列 */
function getSelected(row: SurveyAxis): string[] {
  const value = readKey(asMap(modelValue.value), row.key)
  return multiple.value ? asKeys(value) : asKeys([toText(value)])
}

/** 获取一行答案的展示文本 */
function getRowText(row: SurveyAxis): string {
  return getSelected(row)
    .map((key) => renderLabel(findByKey(cols.value, key)?.label) || key)
    .join(t('listSeparator'))
}

/** 行是否有错误 */
function isInvalid(row: SurveyAxis): boolean {
  return !!props.errors?.some((error) => error.rowKey === row.key)
}

/** 获取单元格的名额提示 */
function getTip(row: SurveyAxis, col: SurveyAxis): string {
  return getSlotTip(context, props.question, buildSlotItemKey(row.key, col.key))
}

/** 单元格是否不可选；已选的始终可以取消 */
function isDisabled(row: SurveyAxis, col: SurveyAxis): boolean {
  if (props.disabled || getSelected(row).includes(col.key)) {
    return !!props.disabled
  }
  return isSlotUnavailable(context, props.question, buildSlotItemKey(row.key, col.key))
}

/** 更新一行答案 */
function updateRow(row: SurveyAxis, value?: string | string[]) {
  const data = { ...asMap(modelValue.value) }
  if (value?.length) {
    data[row.key] = value
  } else {
    delete data[row.key]
  }
  modelValue.value = Object.keys(data).length > 0 ? data : undefined
}

/** 选中或取消一格 */
function handleChange(row: SurveyAxis, col: SurveyAxis) {
  if (!multiple.value) {
    updateRow(row, col.key)
    return
  }
  const keys = getSelected(row)
  updateRow(
    row,
    keys.includes(col.key) ? keys.filter((key) => key !== col.key) : [...keys, col.key]
  )
}

/** 非必答的单选再次点击已选项时清空 */
function handleClick(row: SurveyAxis, col: SurveyAxis) {
  const required = props.question.required || row.required
  if (!multiple.value && !required && getSelected(row).includes(col.key)) {
    updateRow(row)
  }
}
</script>

<template>
  <div v-if="readonly" class="matrix-choice__texts">
    <div v-for="row in rows" :key="row.key">
      {{ renderLabel(row.label) }}：{{ getRowText(row) || t('unanswered') }}
    </div>
  </div>
  <div v-else-if="compact" class="matrix-choice__cards">
    <div
      v-for="row in rows"
      :key="row.key"
      class="matrix-choice__card"
      :class="{ 'is-error': isInvalid(row) }"
      :role="multiple ? 'group' : 'radiogroup'"
      :aria-label="renderLabel(row.label)"
    >
      <div class="matrix-choice__row-label">
        {{ renderLabel(row.label) }}
        <span v-if="row.required && !question.required" class="matrix-choice__required">*</span>
      </div>
      <label v-for="(col, index) in cols" :key="col.key" class="matrix-choice__option">
        <input
          :type="multiple ? 'checkbox' : 'radio'"
          :name="`${groupName}-${row.key}`"
          :checked="getSelected(row).includes(col.key)"
          :disabled="isDisabled(row, col)"
          :aria-invalid="(isInvalid(row) && index === 0) || undefined"
          @change="handleChange(row, col)"
          @click="handleClick(row, col)"
        />
        <span class="matrix-choice__option-label">{{ renderLabel(col.label) }}</span>
        <span v-if="getTip(row, col)" class="matrix-choice__tip">{{ getTip(row, col) }}</span>
      </label>
    </div>
  </div>
  <div v-else class="matrix-choice__scroll">
    <table class="matrix-choice__table" :aria-labelledby="labelId">
      <thead>
        <tr>
          <th></th>
          <th v-for="col in cols" :key="col.key" scope="col">{{ renderLabel(col.label) }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.key" :class="{ 'is-error': isInvalid(row) }">
          <th scope="row">
            {{ renderLabel(row.label) }}
            <span v-if="row.required && !question.required" class="matrix-choice__required">*</span>
          </th>
          <td v-for="(col, index) in cols" :key="col.key">
            <label class="matrix-choice__cell">
              <input
                :type="multiple ? 'checkbox' : 'radio'"
                :name="`${groupName}-${row.key}`"
                :checked="getSelected(row).includes(col.key)"
                :disabled="isDisabled(row, col)"
                :aria-label="`${renderLabel(row.label)}${t('comma')}${renderLabel(col.label)}`"
                :aria-invalid="(isInvalid(row) && index === 0) || undefined"
                @change="handleChange(row, col)"
                @click="handleClick(row, col)"
              />
              <span v-if="getTip(row, col)" class="matrix-choice__tip">{{ getTip(row, col) }}</span>
            </label>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style lang="scss" scoped>
.matrix-choice {
  &__texts {
    display: grid;
    gap: 6px;
  }

  &__cards {
    display: grid;
    gap: 12px;
  }

  &__card {
    padding: 12px;
    border: 1px solid var(--survey-border);
    border-radius: 6px;

    &.is-error {
      border-color: var(--el-color-danger);
    }
  }

  &__row-label {
    margin-bottom: 4px;
    font-weight: 500;
  }

  &__required {
    color: var(--el-color-danger);
  }

  &__option {
    display: flex;
    min-height: 44px;
    align-items: center;
    gap: 10px;
  }

  &__option-label {
    min-width: 0;
    flex: 1;
  }

  &__tip {
    display: inline-block;
    width: max-content; // 余量不换行，较长的满额提示超过最大宽度后换行
    max-width: 160px;
    font-size: 12px;
    color: var(--survey-text-secondary);
    flex: none;
    overflow-wrap: anywhere;
  }

  &__scroll {
    overflow-x: auto;
  }

  &__table {
    width: 100%;
    border-collapse: collapse;

    th,
    td {
      padding: 4px 8px;
      font-weight: 400;
      text-align: center;
      border-bottom: 1px solid var(--survey-border);
    }

    thead th {
      min-width: 72px;
      color: var(--survey-text-secondary);
    }

    th:first-child {
      min-width: 120px;
      text-align: left;
    }

    .is-error th {
      color: var(--el-color-danger);
    }
  }

  &__cell {
    display: flex;
    min-height: 40px;
    cursor: pointer;
    align-items: center;
    justify-content: center;
    flex-direction: column;
  }
}

input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--survey-primary);
  flex: none;
}
</style>
