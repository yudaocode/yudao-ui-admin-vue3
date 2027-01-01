<!-- 答卷的题目筛选条件 -->
<script lang="ts" setup>
import type { SurveyOption } from '@/api/survey/types'

import type { DatePickerType } from 'element-plus'

import type { FilterForm, FilterRule } from '../utils'

import { toPlainText } from '@/utils'
import { SurveyAnswerFilterLogicOptions, SurveyDateGranularityEnum } from '@/utils/constants'
import { defaultProps, handleTree } from '@/utils/tree'
import { getDateFormat } from '@/views/survey/components/schema'

import { useDataContext } from '../use-data-context'
import {
  createFilterForm,
  getFilterCols,
  getFilterOperatorLabel,
  getFilterRows,
  getFilterRule,
  getFilterValueTip,
  isRangeFilterOperator,
  isUnaryFilterOperator,
  MAX_FILTER_COUNT,
  MAX_FILTER_VALUE_LENGTH
} from '../utils'

defineOptions({ name: 'SurveyDataAnswerFilter' })
defineProps<{
  disabled?: boolean // 是否停用，所选状态的答卷不支持题目条件时为 true
}>()
const forms = defineModel<FilterForm[]>({ required: true })
const logic = defineModel<string>('logic', { required: true }) // 条件之间的关系，参见 SurveyAnswerFilterLogicEnum 枚举

const { areas, depts, loadAreas, loadDepts, loadUsers, questions, users } = useDataContext()

const items = computed(() =>
  forms.value.map((form) => {
    const question = questions.value.find((item) => item.key === form.questionKey)?.question
    const cols = question ? getFilterCols(question) : []
    const rule =
      question && (cols.length === 0 || form.columnKey)
        ? getFilterRule(question, form.columnKey)
        : undefined
    return {
      form,
      question,
      rows: question ? getFilterRows(question) : [],
      cols,
      rule,
      options: toPlainOptions(rule?.options)
    }
  })
)
const areaOptions = computed<any[]>(() => areas.value)
const userOptions = computed(() =>
  users.value.map(({ deptName, id, nickname }) => ({
    value: String(id),
    label: deptName ? `${nickname}（${deptName}）` : nickname
  }))
)
const deptTree = computed(() =>
  handleTree(
    depts.value.map(({ id, name, parentId }) => ({
      id: String(id),
      name,
      parentId: String(parentId)
    }))
  )
)
const cascaderProps = { value: 'key', label: 'label', checkStrictly: true, emitPath: false }
const areaProps = { value: 'id', label: 'name', checkStrictly: true, emitPath: false }

/** 添加条件 */
function handleAdd() {
  forms.value.push(createFilterForm())
}

/** 按所选的题目与列重置操作符和取值 */
function resetRule(form: FilterForm, rule?: FilterRule) {
  form.operator = rule?.operators[0] ?? ''
  resetValue(form)
}

/** 清空取值 */
function resetValue(form: FilterForm) {
  form.value = ''
  form.value2 = ''
}

/** 切换操作符；单值与区间的含义不同，切换后清空取值 */
function handleOperatorChange(form: FilterForm, operator: string) {
  if (
    isUnaryFilterOperator(operator) ||
    isRangeFilterOperator(operator) !== isRangeFilterOperator(form.operator)
  ) {
    resetValue(form)
  }
  form.operator = operator
}

/** 选择日期区间 */
function handleDateRangeChange(form: FilterForm, range?: null | string[]) {
  form.value = range?.[0] ?? ''
  form.value2 = range?.[1] ?? ''
}

/** 获取日期的填写粒度，预约日期固定为年月日 */
function getGranularity(rule: FilterRule): string {
  return rule.granularity ?? SurveyDateGranularityEnum.DATE
}

/** 切换题目 */
async function handleQuestionChange(form: FilterForm) {
  const question = questions.value.find((item) => item.key === form.questionKey)?.question
  if (!question) {
    return
  }
  form.rowKey = ''
  form.columnKey = getFilterCols(question)[0]?.key ?? ''
  const rule = getFilterRule(question, form.columnKey)
  resetRule(form, rule)
  if (rule.control === 'area') {
    await loadAreas()
  } else if (rule.control === 'user') {
    await loadUsers()
  } else if (rule.control === 'dept') {
    await loadDepts()
  }
}

/** 转为下拉、级联可用的纯文本选项 */
function toPlainOptions(
  options?: SurveyOption[]
): { children?: any[]; key: string; label: string }[] {
  return (options ?? []).map((item) => ({
    key: item.key,
    label: toPlainText(item.label) || item.key,
    children: item.children?.length ? toPlainOptions(item.children) : undefined
  }))
}
</script>

<template>
  <div class="flex flex-col gap-8px">
    <div v-if="forms.length > 1" class="flex items-center gap-8px">
      <span class="text-13px text-[var(--el-text-color-secondary)]">匹配方式</span>
      <ElRadioGroup v-model="logic" size="small" aria-label="匹配方式">
        <ElRadioButton
          v-for="item in SurveyAnswerFilterLogicOptions"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </ElRadioButton>
      </ElRadioGroup>
    </div>
    <div v-for="(item, index) in items" :key="index" class="flex flex-wrap items-center gap-8px">
      <ElSelect
        v-model="item.form.questionKey"
        filterable
        placeholder="选择题目"
        aria-label="题目"
        class="!w-260px"
        @change="handleQuestionChange(item.form)"
      >
        <ElOption
          v-for="question in questions"
          :key="question.key"
          :label="question.removed ? `${question.title}（已删除）` : question.title"
          :value="question.key"
        />
      </ElSelect>
      <ElSelect
        v-if="item.rows.length"
        v-model="item.form.rowKey"
        clearable
        placeholder="任意行"
        aria-label="矩阵行"
        :empty-values="[null, undefined, '']"
        :value-on-clear="''"
        class="!w-150px"
      >
        <ElOption v-for="row in item.rows" :key="row.key" :label="row.label" :value="row.key" />
      </ElSelect>
      <ElSelect
        v-if="item.cols.length && item.question"
        v-model="item.form.columnKey"
        aria-label="列"
        class="!w-150px"
        @change="resetRule(item.form, getFilterRule(item.question, item.form.columnKey))"
      >
        <ElOption v-for="col in item.cols" :key="col.key" :label="col.label" :value="col.key" />
      </ElSelect>
      <template v-if="item.rule">
        <ElSelect
          :model-value="item.form.operator"
          aria-label="比较方式"
          class="!w-110px"
          @update:model-value="(operator) => handleOperatorChange(item.form, operator)"
        >
          <ElOption
            v-for="operator in item.rule.operators"
            :key="operator"
            :label="getFilterOperatorLabel(operator, item.rule.control)"
            :value="operator"
          />
        </ElSelect>
        <template v-if="!isUnaryFilterOperator(item.form.operator)">
          <template v-if="isRangeFilterOperator(item.form.operator)">
            <ElDatePicker
              v-if="item.rule.control === 'date'"
              :model-value="item.form.value ? [item.form.value, item.form.value2] : []"
              :type="`${getGranularity(item.rule)}range` as DatePickerType"
              :value-format="getDateFormat(getGranularity(item.rule))"
              :clearable="false"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              class="!w-240px"
              @update:model-value="(range) => handleDateRangeChange(item.form, range)"
            />
            <template v-else-if="item.rule.control === 'time'">
              <ElTimePicker
                v-model="item.form.value"
                format="HH:mm"
                value-format="HH:mm"
                :clearable="false"
                placeholder="开始时间"
                class="!w-120px"
              />
              <span>~</span>
              <ElTimePicker
                v-model="item.form.value2"
                format="HH:mm"
                value-format="HH:mm"
                :clearable="false"
                placeholder="结束时间"
                class="!w-120px"
              />
            </template>
            <template v-else>
              <ElInput
                v-model="item.form.value"
                type="number"
                placeholder="最小值"
                aria-label="最小值"
                class="!w-100px"
              />
              <span>~</span>
              <ElInput
                v-model="item.form.value2"
                type="number"
                placeholder="最大值"
                aria-label="最大值"
                class="!w-100px"
              />
            </template>
          </template>
          <ElSelect
            v-else-if="item.rule.control === 'select'"
            v-model="item.form.value"
            filterable
            placeholder="选择选项"
            aria-label="选项"
            class="!w-220px"
          >
            <ElOption
              v-for="option in item.options"
              :key="option.key"
              :label="option.label"
              :value="option.key"
            />
          </ElSelect>
          <ElCascader
            v-else-if="item.rule.control === 'cascader'"
            v-model="item.form.value"
            filterable
            :options="item.options"
            :props="cascaderProps"
            placeholder="选择任意一级"
            class="!w-220px"
          />
          <ElCascader
            v-else-if="item.rule.control === 'area'"
            :model-value="item.form.value ? Number(item.form.value) : undefined"
            filterable
            :options="areaOptions"
            :props="areaProps"
            placeholder="选择任意一级地区"
            class="!w-220px"
            @update:model-value="(value) => (item.form.value = String(value ?? ''))"
          />
          <ElSelectV2
            v-else-if="item.rule.control === 'user'"
            v-model="item.form.value"
            filterable
            :options="userOptions"
            placeholder="选择成员"
            aria-label="成员"
            class="!w-220px"
          />
          <ElTreeSelect
            v-else-if="item.rule.control === 'dept'"
            v-model="item.form.value"
            filterable
            check-strictly
            :data="deptTree"
            :props="defaultProps"
            node-key="id"
            :render-after-expand="false"
            placeholder="选择部门"
            aria-label="部门"
            class="!w-220px"
          />
          <ElDatePicker
            v-else-if="item.rule.control === 'date' || item.rule.control === 'booking'"
            v-model="item.form.value"
            :type="getGranularity(item.rule) as DatePickerType"
            :value-format="
              item.rule.control === 'booking'
                ? 'YYYYMMDD'
                : getDateFormat(getGranularity(item.rule))
            "
            :clearable="false"
            placeholder="选择日期"
            class="!w-220px"
          />
          <ElTimePicker
            v-else-if="item.rule.control === 'time'"
            v-model="item.form.value"
            format="HH:mm"
            value-format="HH:mm"
            :clearable="false"
            placeholder="选择时间"
            class="!w-220px"
          />
          <ElInput
            v-else
            v-model="item.form.value"
            :type="item.rule.control === 'number' ? 'number' : 'text'"
            :maxlength="MAX_FILTER_VALUE_LENGTH"
            :placeholder="
              item.rule.control === 'number' && item.question
                ? `输入${getFilterValueTip(item.question)}`
                : '输入内容'
            "
            class="!w-220px"
          />
        </template>
      </template>
      <ElButton link type="danger" @click="forms.splice(index, 1)">移除</ElButton>
    </div>
    <div class="flex items-center gap-8px">
      <ElButton
        link
        type="primary"
        :disabled="disabled || forms.length >= MAX_FILTER_COUNT || questions.length === 0"
        @click="handleAdd"
      >
        <Icon icon="ep:plus" class="mr-5px" />添加题目条件
      </ElButton>
      <span class="text-12px text-[var(--el-text-color-secondary)]">
        <template v-if="disabled">
          作废与甄别淘汰的答卷不支持题目条件，已添加的条件会自动移除
        </template>
        <template v-else>最多 {{ MAX_FILTER_COUNT }} 条；只匹配有效答卷</template>
      </span>
    </div>
  </div>
</template>
