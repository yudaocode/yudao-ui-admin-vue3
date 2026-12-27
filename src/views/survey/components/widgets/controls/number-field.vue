<!-- 数字输入框：只接受数字字符，不自动改写超出范围的值，由校验给出提示 -->
<script lang="ts" setup>
import { isInexactNumber, parseNumber, toNumberText } from '@/utils'

import { toText } from '../../schema'

defineOptions({ name: 'SurveyNumberField', inheritAttrs: false })

const props = defineProps<{
  disabled?: boolean // 是否禁用
  invalid?: boolean // 是否标记为错误
  min?: number | null // 最小值，不小于 0 时手机弹出数字键盘
  placeholder?: string // 占位提示
  unit?: string // 单位
}>()

const modelValue = defineModel<any>() // 数值，清空时为 undefined；无法准确表示时为输入的原文

const text = ref(toText(modelValue.value))
const inputMode = computed(() => ((props.min ?? 0) < 0 ? 'text' : 'decimal'))

/** 输入时过滤无效字符，并回写数值 */
function handleInput(value: string) {
  const [integer, ...decimals] = value.replace(/[^\d.-]/g, '').split('.')
  const sign = integer.startsWith('-') ? '-' : ''
  const digits = integer.replace(/-/g, '')
  const decimal = decimals.join('').replace(/-/g, '')
  text.value = sign + digits + (decimals.length > 0 ? `.${decimal}` : '')
  if (!digits && !decimal) {
    modelValue.value = undefined
    return
  }
  const numberText = `${sign}${digits || '0'}${decimal ? `.${decimal}` : ''}`
  // 转为数值会改变大小时保留原文，由校验提示并阻止提交
  modelValue.value = isInexactNumber(numberText)
    ? numberText
    : (parseNumber(numberText) ?? undefined)
}

/** 失焦后统一写法，如去掉末尾的小数点 */
function handleBlur() {
  text.value = toText(modelValue.value)
}

watch(modelValue, (value) => {
  // 正在输入的「1.」「1.0」与数值相等，不改写，避免打断输入
  if (toNumberText(text.value.replace(/\.$/, '')) !== toNumberText(value)) {
    text.value = toText(value)
  }
})
</script>

<template>
  <ElInput
    v-bind="$attrs"
    :model-value="text"
    :disabled="disabled"
    :placeholder="placeholder"
    :inputmode="inputMode"
    :aria-invalid="invalid || undefined"
    autocomplete="off"
    maxlength="20"
    @update:model-value="handleInput"
    @blur="handleBlur"
  >
    <template v-if="unit" #suffix>{{ unit }}</template>
  </ElInput>
</template>
