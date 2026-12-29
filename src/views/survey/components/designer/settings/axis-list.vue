<!-- 矩阵行、矩阵列与填空项：增删、排序、批量编辑、类型、必填与列选项 -->
<script lang="ts" setup>
import type { SurveyAxis, SurveyQuestion } from '@/api/survey/types'

import VueDraggable from 'vuedraggable'

import { toPlainText } from '@/utils'
import { SurveyCellTypeEnum, SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  createSurveyAxis,
  createSurveyOption,
  getCellType,
  SURVEY_CHOICE_CELL_TYPES,
  SURVEY_MATRIX_CHOICE_TYPES
} from '@/views/survey/components/schema'

import LinesDialog from '../common/lines-dialog.vue'
import PlainInput from '../common/plain-input.vue'
import { applyAxisLines, mapList, patchObject, toRichText } from '../utils'
import OptionList from './option-list.vue'

defineOptions({ name: 'SurveyDesignerAxisList' })

const props = defineProps<{
  question: SurveyQuestion // 题目
  field: 'blanks' | 'cols' | 'rows' // 编辑的列表
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion, input?: boolean] }>()

const MAX_AXES = 100 // 行、列上限，超出后填写页难以作答
const META = {
  rows: { name: '行', prefix: 'r_' },
  cols: { name: '列', prefix: 'c_' },
  blanks: { name: '填空', prefix: 'b_' }
} as const
const CELL_TYPES: { value: string; label: string }[] = [
  { value: SurveyCellTypeEnum.TEXT, label: '文本' },
  { value: SurveyCellTypeEnum.NUMBER, label: '数字' },
  { value: SurveyCellTypeEnum.SELECT, label: '下拉' },
  { value: SurveyCellTypeEnum.RADIO, label: '单选' },
  { value: SurveyCellTypeEnum.CHECKBOX, label: '多选' },
  { value: SurveyCellTypeEnum.DATE, label: '日期' }
]
const PLACEHOLDER_CELL_TYPES: string[] = [
  SurveyCellTypeEnum.TEXT,
  SurveyCellTypeEnum.NUMBER,
  SurveyCellTypeEnum.SELECT,
  SurveyCellTypeEnum.DATE
] // 可以设置占位提示的单元格类型

const message = useMessage()

const linesRef = ref<InstanceType<typeof LinesDialog>>()
const expandedKey = ref<string>() // 展开设置的列

const meta = computed(() => META[props.field])
const list = computed(() => props.question[props.field] ?? [])
const type = computed(() => props.question.type)
const fixed = computed(() => type.value === SurveyQuestionTypeEnum.HORZ_BLANK) // 横向填空的个数由句子中的空位决定
const typed = computed(
  () =>
    type.value === SurveyQuestionTypeEnum.MATRIX_AUTO ||
    type.value === SurveyQuestionTypeEnum.MATRIX_MIXED
)
const cellTypes = computed(() => {
  if (props.field === 'blanks') {
    return CELL_TYPES.filter(
      (item) => item.value === SurveyCellTypeEnum.TEXT || item.value === SurveyCellTypeEnum.NUMBER
    )
  }
  return props.field === 'cols' && typed.value ? CELL_TYPES : []
})
const requirable = computed(() => {
  const choice = SURVEY_MATRIX_CHOICE_TYPES.includes(type.value)
  return props.field !== 'cols' || !choice
}) // 矩阵单选、多选的列是候选项，没有必填

/** 提交列表 */
function change(axes: SurveyAxis[], input = false) {
  emit('change', patchObject(props.question, { [props.field]: axes }), input)
}

/** 创建一项；组合矩阵的列默认为文本 */
function createAxis(label: string): SurveyAxis {
  const cellType = cellTypes.value.length > 0 ? SurveyCellTypeEnum.TEXT : undefined
  return createSurveyAxis(label, meta.value.prefix, cellType)
}

/** 修改一项 */
function handleUpdate(key: string, patch: Partial<SurveyAxis>, input = false) {
  change(
    mapList(list.value, (item) => (item.key === key ? patchObject(item, patch) : item)),
    input
  )
}

/** 修改单元格类型；有选项的类型之间沿用原选项 */
function handleTypeChange(axis: SurveyAxis, cellType: string) {
  const needOptions = SURVEY_CHOICE_CELL_TYPES.includes(cellType)
  const options = axis.options?.length
    ? axis.options
    : ['选项 1', '选项 2'].map((label) => createSurveyOption(label))
  handleUpdate(axis.key, { type: cellType, options: needOptions ? options : undefined })
  expandedKey.value = needOptions ? axis.key : expandedKey.value
}

/** 在指定位置之后插入 */
function handleInsert(index: number, labels?: string[]) {
  if (fixed.value) {
    return
  }
  const names = labels ?? [`${meta.value.name} ${list.value.length + 1}`]
  if (list.value.length + names.length > MAX_AXES) {
    message.warning(`最多 ${MAX_AXES} 个${meta.value.name}`)
    return
  }
  const next = [...list.value]
  next.splice(index + 1, 0, ...names.map((label) => createAxis(toRichText(label))))
  change(next)
}

/** 删除，至少保留 1 个 */
function handleDelete(index: number) {
  if (!fixed.value && list.value.length > 1) {
    change(list.value.filter((_, itemIndex) => itemIndex !== index))
  }
}

/** 批量编辑 */
function handleBatch() {
  const { name } = meta.value
  linesRef.value?.open({
    title: `批量编辑${name}`,
    text: list.value.map((axis) => toPlainText(axis.label)).join('\n'),
    tip: `每行一个${name}。只修改名称的${name}保留原有的逻辑与名额设置。`,
    onConfirm: (text) => {
      const next = applyAxisLines(list.value, text, createAxis)
      if (next.length === 0 || next.length > MAX_AXES) {
        message.warning(`${name}的数量须为 1 到 ${MAX_AXES}`)
        return false
      }
      change(next)
    }
  })
}

/** 该列能否设置占位提示 */
function hasPlaceholder(axis: SurveyAxis) {
  return PLACEHOLDER_CELL_TYPES.includes(getCellType(props.question, axis))
}

/** 是否有更多设置 */
function isExpandable(axis: SurveyAxis) {
  const inputRow = props.field === 'rows'
  const choice = SURVEY_MATRIX_CHOICE_TYPES.includes(type.value)
  return !inputRow && !choice && (hasPlaceholder(axis) || !!axis.options)
}
</script>

<template>
  <div class="w-full">
    <VueDraggable
      :model-value="list"
      item-key="key"
      handle=".axis-list__handle"
      :animation="150"
      @update:model-value="(value: SurveyAxis[]) => change(value)"
    >
      <template #item="{ element, index }: { element: SurveyAxis; index: number }">
        <div class="mb-6px">
          <div class="flex items-center gap-6px">
            <span class="axis-list__handle" title="拖动排序">
              <Icon icon="ic:round-drag-indicator" :size="16" />
            </span>
            <PlainInput
              :model-value="element.label"
              :placeholder="`${meta.name}名称`"
              class="min-w-0 flex-1"
              @update:model-value="(label) => handleUpdate(element.key, { label }, true)"
              @enter="handleInsert(index)"
              @remove="handleDelete(index)"
              v-on="fixed ? {} : { pasteLines: (lines: string[]) => handleInsert(index, lines) }"
            />
            <ElSelect
              v-if="cellTypes.length > 0"
              :model-value="element.type ?? SurveyCellTypeEnum.TEXT"
              aria-label="类型"
              class="!w-74px"
              @change="(value) => handleTypeChange(element, value)"
            >
              <ElOption
                v-for="item in cellTypes"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
            <ElCheckbox
              v-if="requirable"
              :model-value="!!element.required"
              class="!mr-0"
              @change="(value) => handleUpdate(element.key, { required: value ? true : undefined })"
            >
              必填
            </ElCheckbox>
            <ElButton
              v-if="isExpandable(element)"
              link
              title="更多设置"
              aria-label="更多设置"
              :aria-expanded="expandedKey === element.key"
              @click="expandedKey = expandedKey === element.key ? undefined : element.key"
            >
              <Icon :icon="expandedKey === element.key ? 'ep:arrow-up' : 'ep:arrow-down'" />
            </ElButton>
            <ElButton
              v-if="!fixed"
              link
              :title="`删除${meta.name}`"
              :aria-label="`删除${meta.name}`"
              class="!ml-0"
              :disabled="list.length <= 1"
              @click="handleDelete(index)"
            >
              <Icon icon="ep:close" />
            </ElButton>
          </div>
          <!-- 占位提示与列选项 -->
          <div v-if="expandedKey === element.key && isExpandable(element)" class="axis-list__more">
            <ElInput
              v-if="hasPlaceholder(element)"
              :model-value="element.placeholder"
              maxlength="50"
              placeholder="占位提示"
              class="mb-6px"
              @update:model-value="
                (value) => handleUpdate(element.key, { placeholder: value || undefined }, true)
              "
            />
            <OptionList
              v-if="element.options"
              :options="element.options"
              inline
              @change="(options, input) => handleUpdate(element.key, { options }, input)"
            />
          </div>
        </div>
      </template>
    </VueDraggable>
    <div v-if="!fixed">
      <ElButton link type="primary" @click="handleInsert(list.length - 1)">
        <Icon icon="ep:plus" class="mr-2px" />添加{{ meta.name }}
      </ElButton>
      <ElButton link type="primary" @click="handleBatch">批量编辑</ElButton>
    </div>
    <LinesDialog ref="linesRef" />
  </div>
</template>

<style lang="scss" scoped>
.axis-list {
  &__handle {
    display: inline-flex;
    color: var(--el-text-color-placeholder);
    cursor: grab;
  }

  &__more {
    padding: 8px;
    margin: 6px 0 0 22px;
    background: var(--el-fill-color-light);
    border-radius: 4px;
  }
}
</style>
