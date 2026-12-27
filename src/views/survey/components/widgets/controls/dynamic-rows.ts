import type { Ref } from 'vue'

import type { SurveyQuestion } from '@/api/survey/schema'

import { computed } from 'vue'

import { asList, asMap, getIntProp, isEmptyValue, SURVEY_MAX_DYNAMIC_ROWS } from '../../schema'

/** 自增矩阵、子表单的行操作；未填写时按最少行数展示空行 */
export function useDynamicRows(question: () => SurveyQuestion, modelValue: Ref<any>) {
  const minRows = computed(() =>
    Math.max(0, Math.min(SURVEY_MAX_DYNAMIC_ROWS, getIntProp(question(), 'minRows', 0)))
  )
  const maxRows = computed(() =>
    Math.max(
      1,
      minRows.value,
      Math.min(SURVEY_MAX_DYNAMIC_ROWS, getIntProp(question(), 'maxRows', SURVEY_MAX_DYNAMIC_ROWS))
    )
  )
  const rows = computed(() => {
    const list: Record<string, any>[] = asList(modelValue.value).map(asMap)
    // 至少展示一行供填写
    const count = Math.max(1, minRows.value) - list.length
    return count > 0 ? [...list, ...Array.from({ length: count }, () => ({}))] : list
  })
  const canAdd = computed(() => rows.value.length < maxRows.value)
  const canRemove = computed(() => rows.value.length > Math.max(1, minRows.value))

  /** 写回答案；没有内容且行数未超过最少行数时视为未作答 */
  function commit(list: Record<string, any>[]) {
    const unchanged = list.length <= Math.max(1, minRows.value) && isEmptyValue(list)
    modelValue.value = unchanged ? undefined : list
  }

  /** 添加空行 */
  function addRow() {
    if (canAdd.value) {
      commit([...rows.value, {}])
    }
  }

  /** 删除一行 */
  function removeRow(index: number) {
    commit(rows.value.filter((_, rowIndex) => rowIndex !== index))
  }

  /** 更新一行 */
  function updateRow(index: number, row: Record<string, any>) {
    commit(rows.value.map((item, rowIndex) => (rowIndex === index ? row : item)))
  }

  return {
    rows,
    canAdd,
    canRemove,
    addRow,
    removeRow,
    updateRow
  }
}
