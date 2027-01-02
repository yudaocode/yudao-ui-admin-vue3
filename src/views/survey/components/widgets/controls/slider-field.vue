<!-- 滑块加数字输入：未拖动时不产生答案，输入框可直接填写端点值 -->
<script lang="ts" setup>
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import NumberField from './number-field.vue'

defineOptions({ name: 'SurveySliderField' })

const props = defineProps<{
  disabled?: boolean // 是否禁用
  invalid?: boolean // 是否标记为错误
  label?: string // 无障碍标签
  max: number // 最大值
  min: number // 最小值
  step: number // 步长
  unit?: string // 单位
}>()

const modelValue = defineModel<any>()

const t = useSurveyText()

const sliderValue = computed(() =>
  typeof modelValue.value === 'number' ? modelValue.value : props.min
)
const sliderMax = computed(() => Math.max(props.max, props.min))

/** 拖动滑块 */
function handleSlide(value: number | number[]) {
  // 挂载时滑块会按范围修正初值，未作答时忽略回写的最小值
  if (modelValue.value === undefined && value === props.min) {
    return
  }
  modelValue.value = value
}
</script>

<template>
  <div class="slider-field">
    <span class="slider-field__limit">{{ min }}</span>
    <ElSlider
      :model-value="sliderValue"
      :min="min"
      :max="sliderMax"
      :step="step > 0 ? step : 1"
      :disabled="disabled"
      :aria-label="label"
      class="slider-field__slider"
      :class="{ 'is-empty': modelValue === undefined }"
      @update:model-value="handleSlide"
    />
    <span class="slider-field__limit">{{ max }}</span>
    <NumberField
      v-model="modelValue"
      class="slider-field__input"
      :aria-label="label ? `${label}${t('comma')}${t('sliderNumber')}` : t('sliderNumber')"
      :disabled="disabled"
      :invalid="invalid"
      :min="min"
      :unit="unit"
      :placeholder="t('sliderEmpty')"
    />
  </div>
</template>

<style lang="scss" scoped>
.slider-field {
  display: flex;
  align-items: center;
  gap: 12px;

  &__slider {
    min-width: 80px;
    flex: 1;

    &.is-empty :deep(.el-slider__button) {
      background: var(--survey-border);
      border-color: var(--survey-text-secondary);
    }
  }

  &__limit {
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--survey-text-secondary);
  }

  &__input {
    width: 100px;
    flex: none;
  }
}
</style>
