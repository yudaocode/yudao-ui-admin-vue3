<!-- 分值按钮组：量表、NPS 与矩阵量表共用 -->
<script lang="ts" setup>
defineOptions({ name: 'SurveyScaleButtons' })

const props = defineProps<{
  clearable?: boolean // 再次点击是否取消
  disabled?: boolean // 是否禁用
  invalid?: boolean // 是否标记为错误
  label?: string // 无障碍标签
  labelId?: string // 标签元素编号
  max: number // 最大值
  min: number // 最小值
}>()

const modelValue = defineModel<any>()

const MAX_BUTTONS = 101 // 防止错误配置渲染过多按钮

const values = computed(() => {
  const count = Math.max(0, Math.min(MAX_BUTTONS, Math.floor(props.max - props.min) + 1))
  return Array.from({ length: count }, (_, index) => props.min + index)
})
const focusValue = computed(() =>
  values.value.includes(modelValue.value) ? modelValue.value : values.value[0]
)

/** 选择分值 */
function handleSelect(value: number) {
  modelValue.value = props.clearable && modelValue.value === value ? undefined : value
}

/** 方向键切换分值，与原生单选组一致 */
function handleKeydown(event: KeyboardEvent, value: number) {
  const step = { ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1 }[event.key]
  const next = value + (step ?? 0)
  if (!step || !values.value.includes(next)) {
    return
  }
  event.preventDefault()
  modelValue.value = next
  const button = event.currentTarget as HTMLElement
  const sibling = step > 0 ? button.nextElementSibling : button.previousElementSibling
  ;(sibling as HTMLElement | null)?.focus()
}
</script>

<template>
  <div
    class="scale-buttons"
    role="radiogroup"
    :aria-label="label"
    :aria-labelledby="label ? undefined : labelId"
    :aria-invalid="invalid || undefined"
  >
    <button
      v-for="value in values"
      :key="value"
      type="button"
      role="radio"
      class="scale-buttons__item"
      :class="{ 'is-active': modelValue === value }"
      :aria-checked="modelValue === value"
      :disabled="disabled"
      :tabindex="value === focusValue ? 0 : -1"
      @click="handleSelect(value)"
      @keydown="handleKeydown($event, value)"
    >
      {{ value }}
    </button>
  </div>
</template>

<style lang="scss" scoped>
.scale-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  &__item {
    height: 40px;
    min-width: 40px;
    padding: 0 4px;
    font-size: 15px;
    font-variant-numeric: tabular-nums;
    color: var(--survey-text);
    cursor: pointer;
    background: transparent;
    border: 1px solid var(--survey-border);
    border-radius: 6px;
    flex: 1 0 40px;

    &:hover:not(:disabled) {
      border-color: var(--survey-primary);
    }

    &:focus-visible {
      outline: 2px solid var(--survey-primary);
      outline-offset: 1px;
    }

    &:disabled {
      cursor: default;
    }

    &.is-active {
      color: var(--survey-on-primary);
      background: var(--survey-primary);
      border-color: var(--survey-primary);
    }
  }
}
</style>
