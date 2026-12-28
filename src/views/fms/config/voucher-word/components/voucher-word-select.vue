<script lang="ts" setup>
import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'

import { parseId } from '@/utils'

defineOptions({ name: 'FmsVoucherWordSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    options: FmsVoucherWordRespVO[]
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: false,
    filterable: false,
    placeholder: '请选择凭证字'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

/** 选中变化 */
function handleChange(value: unknown) {
  emit('update:modelValue', parseId(value))
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return props.options.find((item) => item.id === id)?.name ?? ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :clearable="clearable"
    :disabled="disabled"
    :filterable="filterable"
    :model-value="modelValue"
    :placeholder="placeholder"
    @update:model-value="handleChange"
  >
    <ElOption v-for="item in options" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
