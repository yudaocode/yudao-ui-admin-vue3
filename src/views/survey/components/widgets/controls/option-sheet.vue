<!-- 底部选择面板：手机端的下拉、级联、省市区与成员部门共用 -->
<script lang="ts" setup>
import type { SurveySheetOption } from '../types'

import { watchDebounced } from '@vueuse/core'

import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { useRenderContext } from '../context'

defineOptions({ name: 'SurveyOptionSheet' })

const props = defineProps<{
  filterable?: boolean // 是否可搜索，选项较多时使用；只支持单层选项
  maxSelect?: number // 最多选择数，仅多选
  multiple?: boolean // 是否多选；多选只支持单层选项
  options: SurveySheetOption[] // 选项，含 children 时逐级选择
  title: string // 标题
  searching?: boolean // 是否正在搜索外部选项
  value: string[] // 当前值：单选、多选为选中的 Key，级联为各级 Key
}>()

const emit = defineEmits<{
  confirm: [value: string[]]
  search: [keyword: string] // 关键词变化，用于补充外部选项
}>()

const MAX_FILTERABLE_COUNT = 200 // 可搜索时最多展示的选项数，避免一次渲染过多
const SEARCH_DELAY = 300 // 停止输入后搜索的延迟，毫秒

const visible = defineModel<boolean>({ default: false })
const t = useSurveyText()
const { popupContainer } = useRenderContext()

const keyword = ref('')
const draft = ref<string[]>([])
const level = ref(0) // 当前正在选择的层级
const listRef = ref<HTMLElement>()

const levels = computed(() => {
  const result: SurveySheetOption[][] = [props.options]
  for (const key of draft.value) {
    const children = result[result.length - 1].find((item) => item.value === key)?.children
    if (props.multiple || !children?.length) {
      break
    }
    result.push(children)
  }
  return result
})
const matchedOptions = computed(() => {
  const list = levels.value[level.value] ?? []
  const text = keyword.value.trim().toLowerCase()
  return text
    ? list.filter(({ label, tip }) => `${label} ${tip ?? ''}`.toLowerCase().includes(text))
    : list
})
const currentOptions = computed(() =>
  props.filterable ? matchedOptions.value.slice(0, MAX_FILTERABLE_COUNT) : matchedOptions.value
)
const isCascade = computed(() => props.options.some((item) => item.children?.length))
const selectedValues = computed(() =>
  props.multiple
    ? draft.value.filter((value) => props.options.some((item) => item.value === value))
    : draft.value
) // 多选只计当前有效的选项

/** 选项是否已选 */
function isSelected(option: SurveySheetOption): boolean {
  return props.multiple
    ? selectedValues.value.includes(option.value)
    : draft.value[level.value] === option.value
}

/** 选项是否不可选；达到最多选择数后只能取消 */
function isDisabled(option: SurveySheetOption): boolean {
  if (isSelected(option)) {
    return false
  }
  const full =
    !!props.multiple &&
    !!props.maxSelect &&
    selectedValues.value.length >= props.maxSelect &&
    !option.exclusive
  return !!option.disabled || full
}

/** 层级标签文案 */
function getLevelLabel(index: number): string {
  return (
    levels.value[index]?.find((item) => item.value === draft.value[index])?.label ??
    t('selectPlaceholder')
  )
}

/** 切换多选项，互斥项只能单独选择 */
function toggleOption(option: SurveySheetOption) {
  if (selectedValues.value.includes(option.value)) {
    draft.value = selectedValues.value.filter((key) => key !== option.value)
    return
  }
  const exclusiveKeys = props.options.filter((item) => item.exclusive).map((item) => item.value)
  draft.value = option.exclusive
    ? [option.value]
    : [...selectedValues.value.filter((key) => !exclusiveKeys.includes(key)), option.value]
}

/** 确认选择 */
function handleConfirm() {
  emit('confirm', [...selectedValues.value])
  visible.value = false
}

/** 选择选项；级联进入下一级，到达末级时直接确认 */
function handleSelect(option: SurveySheetOption) {
  if (isDisabled(option)) {
    return
  }
  if (props.multiple) {
    toggleOption(option)
    return
  }
  draft.value = [...draft.value.slice(0, level.value), option.value]
  if (option.children?.length) {
    level.value++
    listRef.value?.scrollTo({ top: 0 })
    return
  }
  handleConfirm()
}

/** 清空选择 */
function handleClear() {
  draft.value = []
  handleConfirm()
}

/** 关键词变化后延迟搜索，避免连续输入时频繁请求 */
watchDebounced(keyword, (value) => visible.value && emit('search', value), {
  debounce: SEARCH_DELAY
})

/** 打开时从当前值开始选择 */
watch(visible, (open) => {
  if (open) {
    keyword.value = ''
    draft.value = [...props.value]
    level.value = props.multiple
      ? 0
      : Math.max(0, Math.min(draft.value.length, levels.value.length) - 1)
  }
})
</script>

<template>
  <ElDrawer
    v-model="visible"
    direction="btt"
    size="70%"
    :title="title"
    :append-to="popupContainer ?? 'body'"
    append-to-body
    class="option-sheet"
  >
    <div v-if="isCascade" class="option-sheet__levels">
      <button
        v-for="(_, index) in levels"
        :key="index"
        type="button"
        class="option-sheet__level"
        :class="{ 'is-active': index === level }"
        @click="level = index"
      >
        {{ getLevelLabel(index) }}
      </button>
    </div>
    <ElInput
      v-if="filterable"
      v-model="keyword"
      class="option-sheet__search"
      size="large"
      :aria-label="t('searchOptions')"
      :placeholder="t('searchPlaceholder')"
      clearable
    />
    <div ref="listRef" class="option-sheet__list" role="listbox" :aria-multiselectable="multiple">
      <button
        v-for="option in currentOptions"
        :key="option.value"
        type="button"
        role="option"
        class="option-sheet__item"
        :class="{ 'is-active': isSelected(option) }"
        :aria-selected="isSelected(option)"
        :disabled="isDisabled(option)"
        @click="handleSelect(option)"
      >
        <span class="option-sheet__label">{{ option.label }}</span>
        <span v-if="option.tip" class="option-sheet__tip">{{ option.tip }}</span>
        <Icon v-if="isSelected(option)" icon="ep:check" />
      </button>
      <div v-if="currentOptions.length === 0" class="option-sheet__empty">
        {{ searching ? t('searching') : t('noMatchedOptions') }}
      </div>
      <div v-else-if="matchedOptions.length > currentOptions.length" class="option-sheet__empty">
        {{ t('sheetLimit', { count: currentOptions.length }) }}
      </div>
    </div>
    <template #footer>
      <div class="option-sheet__footer">
        <button type="button" class="option-sheet__button" @click="handleClear">{{
          t('clearAll')
        }}</button>
        <button
          v-if="multiple"
          type="button"
          class="option-sheet__button is-primary"
          @click="handleConfirm"
        >
          {{ t('confirm') }}
        </button>
      </div>
    </template>
  </ElDrawer>
</template>

<style lang="scss" scoped>
.option-sheet {
  &__levels {
    display: flex;
    padding-bottom: 8px;
    overflow-x: auto;
    border-bottom: 1px solid var(--survey-border);
    gap: 16px;
  }

  &__level {
    min-height: 44px;
    padding: 0;
    color: var(--survey-text);
    white-space: nowrap;
    background: transparent;
    border: 0;

    &.is-active {
      color: var(--survey-primary);
    }
  }

  // iOS 聚焦字号小于 16px 的输入框时会自动放大页面
  &__search {
    margin-bottom: 8px;
    font-size: 16px;
  }

  &__item {
    display: flex;
    width: 100%;
    min-height: 48px;
    padding: 8px 0;
    font-size: 16px;
    color: var(--survey-text);
    text-align: left;
    background: transparent;
    border: 0;
    border-bottom: 1px solid var(--survey-border);
    align-items: center;
    gap: 8px;

    &.is-active {
      color: var(--survey-primary);
    }

    &:disabled {
      opacity: 0.5;
    }
  }

  &__label {
    min-width: 0;
    flex: 1;
    overflow-wrap: anywhere;
  }

  &__tip {
    font-size: 12px;
    color: var(--survey-text-secondary);
  }

  &__empty {
    padding: 32px 0;
    color: var(--survey-text-secondary);
    text-align: center;
  }

  &__footer {
    display: flex;
    padding-bottom: env(safe-area-inset-bottom);
    gap: 12px;
  }

  &__button {
    height: 44px;
    font-size: 16px;
    color: var(--survey-text);
    background: transparent;
    border: 1px solid var(--survey-border);
    border-radius: 6px;
    flex: 1;

    &.is-primary {
      color: var(--survey-on-primary);
      background: var(--survey-primary);
      border-color: var(--survey-primary);
    }
  }
}
</style>
