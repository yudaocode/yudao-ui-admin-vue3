<!-- 下拉题：下拉单选、下拉多选、级联、省市区 -->
<script lang="ts" setup>
import type { SurveyOption } from '@/api/survey/types'

import type { SurveyAreaNode, SurveySheetOption, SurveyWidgetProps } from './types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'

import { asKeys, asMap, findByKey, getIntProp, getProp, isChoiceType, toText } from '../schema'
import { getSlotTip, isSlotUnavailable, useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import {
  buildChoiceAnswer,
  formatChoice,
  getChoiceText,
  getValidChoiceKeys,
  toggleChoiceKey
} from './controls/choice'
import OptionSheet from './controls/option-sheet.vue'

defineOptions({ name: 'SurveySelect' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const context = useRenderContext()
const { areaNames, areaState, areaTree, compact, popupContainer, renderLabel } = context

const sheetVisible = ref(false)

const isChoice = computed(() => isChoiceType(props.question.type))
const isAddress = computed(() => props.question.type === SurveyQuestionTypeEnum.ADDRESS)
const multiple = computed(() => props.question.type === SurveyQuestionTypeEnum.SELECT_CHECKBOX)
const invalid = computed(() => (props.errors?.length ?? 0) > 0)
const level = computed(() => Math.max(1, Math.min(3, getIntProp(props.question, 'level', 3))))
const maxSelect = computed(() =>
  multiple.value ? Math.max(0, getIntProp(props.question, 'maxSelect', 0)) : 0
)
const hasDetail = computed(() => isAddress.value && getProp(props.question, 'detail') === true)
const placeholder = computed(
  () =>
    toText(getProp(props.question, 'placeholder')) || (isAddress.value ? '请选择省市区' : '请选择')
)

const validOptions = computed(() => props.options ?? props.question.options ?? []) // 当前有效的选项

const choiceOptions = computed<SurveySheetOption[]>(() =>
  validOptions.value.map((option) => {
    return {
      value: option.key,
      label: renderLabel(option.label),
      tip: getSlotTip(context, props.question, option.key),
      disabled: isSlotUnavailable(context, props.question, option.key),
      exclusive: option.exclusive
    }
  })
) // 选择题的选项，附带名额提示

/** 级联选项转面板选项 */
function toCascaderOptions(options: SurveyOption[]): SurveySheetOption[] {
  return options.map((option) => ({
    value: option.key,
    label: renderLabel(option.label),
    children: option.children?.length ? toCascaderOptions(option.children) : undefined
  }))
}

/** 地区转面板选项，只保留题目要求的层级 */
function toAreaOptions(nodes: SurveyAreaNode[], depth: number): SurveySheetOption[] {
  return nodes.map((node) => ({
    value: String(node.id),
    label: node.name,
    children:
      depth > 1 && node.children?.length ? toAreaOptions(node.children, depth - 1) : undefined
  }))
}

const treeOptions = computed(() => {
  if (isAddress.value) {
    return toAreaOptions(areaTree.value, level.value)
  }
  return isChoice.value ? [] : toCascaderOptions(props.question.options ?? [])
})
const sheetOptions = computed(() => (isChoice.value ? choiceOptions.value : treeOptions.value))
const structureOptions = computed(() =>
  context.mode.value === 'structure' && !isAddress.value ? flattenOptions(sheetOptions.value) : []
) // 查看结构时下拉框不能展开，直接列出全部选项

const selectedKeys = computed(() =>
  isChoice.value
    ? getValidChoiceKeys(validOptions.value, modelValue.value)
    : asKeys(asMap(modelValue.value).paths)
)
const detail = computed(() => toText(asMap(modelValue.value).detail))
const otherOptions = computed(() =>
  isChoice.value
    ? (props.question.options ?? []).filter(
        (option) => option.other && selectedKeys.value.includes(option.key)
      )
    : []
)

const pathText = computed(() => {
  if (isAddress.value) {
    return selectedKeys.value.map((code) => areaNames.value.get(code) ?? code).join(' / ')
  }
  let options = props.question.options
  const labels = selectedKeys.value.map((key) => {
    const option = findByKey(options, key)
    options = option?.children
    return renderLabel(option?.label) || key
  })
  return labels.join(' / ')
}) // 级联与省市区的展示文本
const answerText = computed(() => {
  if (isChoice.value) {
    return formatChoice(props.question.options ?? [], modelValue.value, renderLabel)
  }
  return [pathText.value, hasDetail.value ? detail.value : ''].filter(Boolean).join(' ')
})
const triggerText = computed(() =>
  isChoice.value
    ? choiceOptions.value
        .filter((option) => selectedKeys.value.includes(option.value))
        .map((option) => option.label)
        .join('、')
    : pathText.value
)

/** 按层级展开选项，路径用作列表的唯一标识 */
function flattenOptions(
  options: SurveySheetOption[],
  parentPath = '',
  depth = 0
): { depth: number; label: string; path: string }[] {
  return options.flatMap(({ value, label, children }) => {
    const path = `${parentPath}/${value}`
    return [{ depth, label, path }, ...flattenOptions(children ?? [], path, depth + 1)]
  })
}

/** 下拉选项是否不可选；已选的选项始终可以取消 */
function isOptionDisabled(option: SurveySheetOption): boolean {
  if (selectedKeys.value.includes(option.value)) {
    return false
  }
  const reachMax =
    maxSelect.value > 0 && selectedKeys.value.length >= maxSelect.value && !option.exclusive
  return !!option.disabled || reachMax
}

/** 更新选择题选中项 */
function updateKeys(keys: string[]) {
  modelValue.value = buildChoiceAnswer(keys, asMap(modelValue.value).texts)
}

/** 桌面端多选变化；借助新增的那一项处理互斥 */
function handleMultipleChange(keys: string[]) {
  const added = keys.find((key) => !selectedKeys.value.includes(key))
  updateKeys(added ? toggleChoiceKey(validOptions.value, selectedKeys.value, added) : keys)
}

/** 更新级联或省市区路径 */
function updatePath(paths: string[]) {
  if (paths.length === 0) {
    modelValue.value = undefined
    return
  }
  modelValue.value = hasDetail.value && detail.value ? { paths, detail: detail.value } : { paths }
}

/** 更新详细地址；未选地区时也先保留，避免输入丢失 */
function handleDetail(value: string) {
  const paths = selectedKeys.value
  modelValue.value = paths.length > 0 || value ? { paths, detail: value } : undefined
}

/** 更新补充文本 */
function handleText(option: SurveyOption, text: string) {
  const texts = { ...asMap(asMap(modelValue.value).texts) }
  if (text) {
    texts[option.key] = text
  } else {
    delete texts[option.key]
  }
  modelValue.value = buildChoiceAnswer(selectedKeys.value, texts)
}

/** 面板确认 */
function handleConfirm(value: string[]) {
  if (isChoice.value) {
    updateKeys(value)
  } else {
    updatePath(value)
  }
}

/** 省市区题目展示时加载地区数据 */
watch(
  isAddress,
  (address) => {
    if (address) {
      context.loadArea()
    }
  },
  { immediate: true }
)
</script>

<template>
  <AnswerText v-if="readonly" :text="answerText" />
  <div v-else class="survey-select">
    <div v-if="isAddress && areaState === 'failed'" class="survey-select__failed">
      地区数据加载失败
      <button type="button" class="survey-select__retry" @click="context.loadArea()">
        重新加载
      </button>
    </div>
    <template v-if="compact">
      <button
        type="button"
        class="survey-select__trigger"
        :class="{ 'is-empty': !triggerText }"
        :disabled="disabled"
        :aria-labelledby="labelId"
        :aria-invalid="invalid || undefined"
        aria-haspopup="listbox"
        @click="sheetVisible = true"
      >
        <span>{{ triggerText || placeholder }}</span>
        <Icon icon="ep:arrow-down" />
      </button>
      <OptionSheet
        v-model="sheetVisible"
        :title="renderLabel(question.title) || placeholder"
        :options="sheetOptions"
        :value="selectedKeys"
        :multiple="multiple"
        :max-select="maxSelect"
        @confirm="handleConfirm"
      />
    </template>
    <ElSelect
      v-else-if="isChoice"
      class="survey-select__control"
      :model-value="multiple ? selectedKeys : selectedKeys[0]"
      :multiple="multiple"
      :disabled="disabled"
      :placeholder="placeholder"
      :append-to="popupContainer"
      :aria-label="renderLabel(question.title)"
      :aria-invalid="invalid || undefined"
      filterable
      clearable
      @update:model-value="
        multiple ? handleMultipleChange($event ?? []) : updateKeys($event ? [$event] : [])
      "
    >
      <ElOption
        v-for="option in choiceOptions"
        :key="option.value"
        :label="option.label"
        :value="option.value"
        :disabled="isOptionDisabled(option)"
      >
        <div class="flex items-center justify-between gap-12px">
          <span>{{ option.label }}</span>
          <span v-if="option.tip" class="text-12px text-[var(--survey-text-secondary)]">
            {{ option.tip }}
          </span>
        </div>
      </ElOption>
    </ElSelect>
    <ElCascader
      v-else
      class="survey-select__control"
      :model-value="selectedKeys"
      :options="treeOptions"
      :disabled="disabled || (isAddress && areaState === 'loading')"
      :placeholder="isAddress && areaState === 'loading' ? '地区加载中' : placeholder"
      :teleported="false"
      :aria-label="renderLabel(question.title)"
      :aria-invalid="invalid || undefined"
      filterable
      clearable
      @update:model-value="updatePath(asKeys($event))"
    />
    <ul v-if="structureOptions.length > 0" class="survey-select__options">
      <li
        v-for="option in structureOptions"
        :key="option.path"
        :style="{ paddingLeft: `${option.depth * 16}px` }"
      >
        {{ option.label }}
      </li>
    </ul>
    <ElInput
      v-for="option in otherOptions"
      :key="option.key"
      class="survey-select__control mt-8px"
      :model-value="getChoiceText(modelValue, option.key)"
      :disabled="disabled"
      :aria-label="`${renderLabel(option.label)}，补充说明`"
      :placeholder="`${renderLabel(option.label)}，请补充说明`"
      maxlength="500"
      @update:model-value="handleText(option, $event)"
    />
    <ElInput
      v-if="hasDetail"
      class="survey-select__control mt-8px"
      :model-value="detail"
      :disabled="disabled"
      aria-label="详细地址"
      autocomplete="street-address"
      placeholder="请输入详细地址，如街道、门牌号"
      maxlength="200"
      @update:model-value="handleDetail"
    />
  </div>
</template>

<style lang="scss" scoped>
.survey-select {
  &__control {
    width: 100%;
    max-width: 400px;
  }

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

    &:disabled {
      opacity: 0.6;
    }
  }

  &__options {
    padding: 0;
    margin: 8px 0 0;
    line-height: 1.8;
    list-style: none;
  }

  &__failed {
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--el-color-danger);
  }

  &__retry {
    padding: 0 4px;
    color: var(--survey-primary);
    cursor: pointer;
    background: transparent;
    border: 0;
  }
}
</style>
