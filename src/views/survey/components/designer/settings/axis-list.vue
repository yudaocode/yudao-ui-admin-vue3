<!-- 矩阵行、矩阵列与填空项：增删、排序、批量编辑、类型、必填与列选项 -->
<script lang="ts" setup>
import type { SurveyAxis, SurveyQuestion } from '@/api/survey/types'

import VueDraggable from 'vuedraggable'

import { toPlainText } from '@/utils'
import {
  SurveyCellTypeEnum,
  SurveyQuestionTypeEnum,
  SurveyTextFormatOptions
} from '@/utils/constants'
import {
  createSurveyAxis,
  createSurveyOption,
  getCellType,
  SURVEY_CHOICE_CELL_TYPES,
  SURVEY_MATRIX_CHOICE_TYPES,
  SURVEY_MAX_TEXT_LENGTH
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
  handleUpdate(axis.key, {
    type: cellType,
    options: needOptions ? options : undefined,
    placeholder: PLACEHOLDER_CELL_TYPES.includes(cellType) ? axis.placeholder : undefined,
    // 格式与字数只用于文本
    ...(cellType === SurveyCellTypeEnum.TEXT
      ? {}
      : { format: undefined, minLength: undefined, maxLength: undefined })
  })
  expandedKey.value = needOptions ? axis.key : expandedKey.value
}

/** 校验增加后的数量是否超过上限 */
function validateCount(added: number): boolean {
  if (list.value.length + added > MAX_AXES) {
    message.warning(`最多 ${MAX_AXES} 个${meta.value.name}`)
    return false
  }
  return true
}

/** 在指定位置之后插入 */
function handleInsert(index: number) {
  if (fixed.value || !validateCount(1)) {
    return
  }
  const next = [...list.value]
  next.splice(index + 1, 0, createAxis(`${meta.value.name} ${list.value.length + 1}`))
  change(next)
}

/** 粘贴多行：第一行已并入当前项的文案，其余逐行新增 */
function handlePasteLines(index: number, lines: string[]) {
  const [first, ...rest] = lines.map(toRichText)
  if (!validateCount(rest.length)) {
    return
  }
  const next = [...list.value]
  next.splice(index, 1, { ...next[index], label: first }, ...rest.map(createAxis))
  change(next)
}

/** 移除一项，至少保留 1 个 */
function handleRemove(index: number) {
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
    tip: `每行一个${name}。只修改名称的${name}保留原有的逻辑设置。`,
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

/** 该填空项能否限制格式与字数 */
function hasTextLimit(axis: SurveyAxis) {
  return props.field === 'blanks' && getCellType(props.question, axis) === SurveyCellTypeEnum.TEXT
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
      :disabled="fixed"
      :animation="150"
      @update:model-value="(value: SurveyAxis[]) => change(value)"
    >
      <template #item="{ element, index }: { element: SurveyAxis; index: number }">
        <div class="mb-6px">
          <div class="flex items-center gap-6px">
            <span
              v-if="!fixed"
              class="axis-list__handle inline-flex cursor-grab text-[var(--el-text-color-placeholder)]"
              title="拖动排序"
            >
              <Icon icon="ic:round-drag-indicator" :size="16" />
            </span>
            <PlainInput
              :model-value="element.label"
              :placeholder="`${meta.name}名称`"
              class="min-w-0 flex-1"
              @update:model-value="(label) => handleUpdate(element.key, { label }, true)"
              @enter="handleInsert(index)"
              @remove="handleRemove(index)"
              v-on="
                fixed ? {} : { pasteLines: (lines: string[]) => handlePasteLines(index, lines) }
              "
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
              @click="handleRemove(index)"
            >
              <Icon icon="ep:close" />
            </ElButton>
          </div>
          <!-- 占位提示、填空项的格式与字数、列选项 -->
          <div
            v-if="expandedKey === element.key && isExpandable(element)"
            class="ml-22px mt-6px rounded-4px bg-[var(--el-fill-color-light)] p-8px"
          >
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
            <div
              v-if="hasTextLimit(element)"
              class="grid grid-cols-3 gap-6px text-12px leading-20px text-[var(--el-text-color-secondary)]"
            >
              <div>
                <div>格式</div>
                <ElSelect
                  :model-value="element.format ?? undefined"
                  aria-label="格式"
                  placeholder="不限"
                  clearable
                  class="!w-full"
                  @change="(value) => handleUpdate(element.key, { format: value || undefined })"
                >
                  <ElOption
                    v-for="item in SurveyTextFormatOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </ElSelect>
              </div>
              <div>
                <div>最少字数</div>
                <ElInputNumber
                  :model-value="element.minLength ?? undefined"
                  aria-label="最少字数"
                  placeholder="不限"
                  :min="0"
                  :max="SURVEY_MAX_TEXT_LENGTH"
                  :precision="0"
                  :controls="false"
                  class="!w-full"
                  @change="(value) => handleUpdate(element.key, { minLength: value ?? undefined })"
                />
              </div>
              <div>
                <div>最多字数</div>
                <ElInputNumber
                  :model-value="element.maxLength ?? undefined"
                  aria-label="最多字数"
                  placeholder="不限"
                  :min="1"
                  :max="SURVEY_MAX_TEXT_LENGTH"
                  :precision="0"
                  :controls="false"
                  class="!w-full"
                  @change="(value) => handleUpdate(element.key, { maxLength: value ?? undefined })"
                />
              </div>
            </div>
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
