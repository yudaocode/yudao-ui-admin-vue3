<!-- 下拉题：下拉单选、下拉多选、级联、省市区、成员、部门 -->
<script lang="ts" setup>
import type { SurveyOption } from '@/api/survey/types'

import type { SurveyAreaNode, SurveySheetOption, SurveyWidgetProps } from './types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { defaultProps } from '@/utils/tree'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import {
  asKeys,
  asMap,
  findByKey,
  getIntProp,
  getProp,
  isChoiceType,
  isDynamicOption,
  SURVEY_MAX_OTHER_TEXT_LENGTH,
  toText
} from '../schema'
import { getSlotTip, isSlotUnavailable, useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import {
  buildChoiceAnswer,
  formatChoice,
  getChoiceText,
  getSnapshotLabel,
  getValidChoiceKeys,
  toggleChoiceKey
} from './controls/choice'
import { useMember } from './controls/member'
import OptionSheet from './controls/option-sheet.vue'

defineOptions({ name: 'SurveySelect' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const SEARCHABLE_COUNT = 10 // 手机端的选项超过该数量时可以搜索
const REMOTE_COUNT = 50 // 外部选项超过该数量时，搜索同时查询最新的选项
const MAX_REMOTE_COUNT = 100 // 远程搜索时最多展示的选项数，避免一次渲染过多

const t = useSurveyText()
const context = useRenderContext()
const { areaNames, areaState, areaTree, compact, popupContainer, renderLabel } = context
const {
  isMember,
  isUser,
  memberName,
  memberMultiple,
  memberState,
  memberAvailable,
  memberValues,
  memberText,
  memberOptions,
  userOptions,
  deptTree,
  deptCache,
  loadMembers,
  updateMembers
} = useMember(() => props.question, modelValue, context)

const sheetVisible = ref(false)
const keyword = ref('') // 远程搜索的关键词
const searching = ref(false)
let searchId = 0 // 搜索次数，用于丢弃过期的结果

const isChoice = computed(() => isChoiceType(props.question.type))
const isAddress = computed(() => props.question.type === SurveyQuestionTypeEnum.ADDRESS)
const multiple = computed(() =>
  isMember.value
    ? memberMultiple.value
    : props.question.type === SurveyQuestionTypeEnum.SELECT_CHECKBOX
)
const invalid = computed(() => (props.errors?.length ?? 0) > 0)
const memberDisabled = computed(
  () => props.disabled || !memberAvailable.value || memberState.value === 'loading'
)
const controlDisabled = computed(() => (isMember.value ? memberDisabled.value : props.disabled))
const failedText = computed(() => {
  if (isAddress.value && areaState.value === 'failed') {
    return t('areaLoadFailed')
  }
  return isMember.value && memberState.value === 'failed'
    ? t('memberLoadFailed', { name: memberName.value })
    : ''
}) // 选项数据加载失败的提示
const level = computed(() => Math.max(1, Math.min(3, getIntProp(props.question, 'level', 3))))
const maxSelect = computed(() =>
  multiple.value ? Math.max(0, getIntProp(props.question, 'maxSelect', 0)) : 0
)
const hasDetail = computed(() => isAddress.value && getProp(props.question, 'detail') === true)
const placeholder = computed(() => {
  if (isMember.value && memberState.value === 'loading') {
    return t('memberLoading', { name: memberName.value })
  }
  const text = toText(getProp(props.question, 'placeholder'))
  if (text) {
    return text
  }
  if (isMember.value) {
    return t('memberPlaceholder', { name: memberName.value })
  }
  return isAddress.value ? t('areaPlaceholder') : t('selectPlaceholder')
})

const otherPlaceholder = computed(() => toText(getProp(props.question, 'otherPlaceholder'))) // 补充内容的占位提示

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

const remote = computed(
  () =>
    isChoice.value &&
    !props.child &&
    !!context.searchOptions.value &&
    isDynamicOption(props.question) &&
    choiceOptions.value.length > REMOTE_COUNT
) // 是否远程搜索；其余题目直接在已加载的选项中过滤
const displayOptions = computed(() => {
  if (!remote.value) {
    return choiceOptions.value
  }
  const text = keyword.value.trim().toLowerCase()
  if (text) {
    return choiceOptions.value
      .filter((option) => option.label.toLowerCase().includes(text))
      .slice(0, MAX_REMOTE_COUNT)
  }
  // 已选中的选项始终保留，否则下拉框只能显示选项的值
  return choiceOptions.value.filter(
    (option, index) => index < MAX_REMOTE_COUNT || selectedKeys.value.includes(option.value)
  )
}) // 桌面端下拉框展示的选项

/** 搜索选项：先过滤已加载的选项，再查询外部的最新选项，新选项由页面并入题目 */
async function handleSearch(value: string) {
  const id = ++searchId
  keyword.value = value
  if (!remote.value || !value.trim()) {
    searching.value = false
    return
  }
  searching.value = true
  try {
    await context.searchOptions.value?.(props.question.key, value.trim())
  } catch (error) {
    // 已加载的选项仍可选择
    console.warn('选项搜索失败', error)
  } finally {
    if (id === searchId) {
      searching.value = false
    }
  }
}

/** 收起下拉框后清空关键词 */
function handleVisibleChange(visible: boolean) {
  if (!visible) {
    handleSearch('')
  }
}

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
const sheetOptions = computed(() => {
  if (isMember.value) {
    return memberOptions.value
  }
  return isChoice.value ? choiceOptions.value : treeOptions.value
})
const structureOptions = computed(() =>
  context.mode.value === 'structure' && !isAddress.value && !isMember.value
    ? flattenOptions(sheetOptions.value)
    : []
) // 查看结构时下拉框不能展开，直接列出全部选项

const selectedKeys = computed(() => {
  if (isMember.value) {
    return memberValues.value
  }
  return isChoice.value
    ? getValidChoiceKeys(validOptions.value, modelValue.value)
    : asKeys(asMap(modelValue.value).paths)
})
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
    return renderLabel(option?.label) || getSnapshotLabel(modelValue.value, key) || key
  })
  return labels.join(' / ')
}) // 级联与省市区的展示文本，已下线的级联选项使用答案中的文案快照
const answerText = computed(() => {
  if (isMember.value) {
    return memberText.value
  }
  if (isChoice.value) {
    return formatChoice(props.question.options ?? [], modelValue.value, renderLabel)
  }
  return [pathText.value, hasDetail.value ? detail.value : ''].filter(Boolean).join(' ')
})
const triggerText = computed(() => {
  if (isMember.value) {
    return memberText.value
  }
  return isChoice.value
    ? choiceOptions.value
        .filter((option) => selectedKeys.value.includes(option.value))
        .map((option) => option.label)
        .join(t('listSeparator'))
    : pathText.value
})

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
  if (isMember.value) {
    updateMembers(value)
  } else if (isChoice.value) {
    updateKeys(value)
  } else {
    updatePath(value)
  }
}

/** 加载省市区、成员或部门；回看时成员、部门直接展示作答时的名称，不需要加载 */
function loadOptions() {
  if (isAddress.value) {
    context.loadArea()
  } else if (isMember.value && !props.readonly) {
    loadMembers()
  }
}

/** 题目展示时加载选项数据 */
watch(() => props.question.type, loadOptions, { immediate: true })
</script>

<template>
  <AnswerText v-if="readonly" :text="answerText" />
  <div v-else class="survey-select">
    <div v-if="failedText" class="survey-select__failed">
      {{ failedText }}
      <button type="button" class="survey-select__retry" @click="loadOptions">{{
        t('reload')
      }}</button>
    </div>
    <div
      v-else-if="isMember && !memberAvailable && !disabled"
      class="mb-8px text-13px text-[var(--survey-text-secondary)]"
    >
      {{ t('memberUnavailable', { name: memberName }) }}
    </div>
    <template v-if="compact">
      <button
        type="button"
        class="survey-select__trigger"
        :class="{ 'is-empty': !triggerText }"
        :disabled="controlDisabled"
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
        :filterable="isMember || (isChoice && choiceOptions.length > SEARCHABLE_COUNT)"
        :searching="searching"
        @search="handleSearch"
        @confirm="handleConfirm"
      />
    </template>
    <ElSelectV2
      v-else-if="isMember && isUser"
      class="survey-select__control"
      :model-value="multiple ? selectedKeys : selectedKeys[0]"
      :options="userOptions"
      :multiple="multiple"
      :disabled="controlDisabled"
      :placeholder="placeholder"
      :append-to="popupContainer"
      :aria-label="renderLabel(question.title)"
      :aria-invalid="invalid || undefined"
      filterable
      clearable
      @update:model-value="updateMembers"
    />
    <ElTreeSelect
      v-else-if="isMember"
      class="survey-select__control"
      :model-value="multiple ? selectedKeys : selectedKeys[0]"
      :data="deptTree"
      :cache-data="deptCache"
      :props="defaultProps"
      node-key="id"
      :multiple="multiple"
      :disabled="controlDisabled"
      :placeholder="placeholder"
      :append-to="popupContainer"
      :aria-label="renderLabel(question.title)"
      :aria-invalid="invalid || undefined"
      check-strictly
      :render-after-expand="false"
      filterable
      clearable
      @update:model-value="updateMembers"
    />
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
      :remote="remote"
      :remote-method="remote ? handleSearch : undefined"
      :loading="remote && searching && displayOptions.length === 0"
      @visible-change="handleVisibleChange"
      @update:model-value="
        multiple ? handleMultipleChange($event ?? []) : updateKeys($event ? [$event] : [])
      "
    >
      <ElOption
        v-for="option in displayOptions"
        :key="option.value"
        :label="option.label"
        :value="option.value"
        :disabled="isOptionDisabled(option)"
      >
        <div class="flex items-center justify-between gap-12px">
          <span class="min-w-0 truncate">{{ option.label }}</span>
          <span
            v-if="option.tip"
            class="max-w-1/2 flex-none truncate text-12px text-[var(--survey-text-secondary)]"
            :title="option.tip"
          >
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
      :placeholder="isAddress && areaState === 'loading' ? t('areaLoading') : placeholder"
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
      :aria-label="t('otherLabel', { label: renderLabel(option.label) })"
      :placeholder="
        otherPlaceholder || t('otherLabelPlaceholder', { label: renderLabel(option.label) })
      "
      :maxlength="SURVEY_MAX_OTHER_TEXT_LENGTH"
      @update:model-value="handleText(option, $event)"
    />
    <ElInput
      v-if="hasDetail"
      class="survey-select__control mt-8px"
      :model-value="detail"
      :disabled="disabled"
      :aria-label="t('addressDetail')"
      autocomplete="street-address"
      :placeholder="t('addressDetailPlaceholder')"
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
