<!-- 客户选择器：停用客户置底并禁选 -->
<script lang="ts" setup>
import type { ErpCustomerRespVO } from '@/api/erp/sale/customer'

import { getSimpleCustomerList } from '@/api/erp/sale/customer'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'ErpCustomerSelect', inheritAttrs: false })

withDefaults(
  defineProps<{
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    clearable: true,
    placeholder: '请选择客户'
  }
)
const emit = defineEmits<{
  change: [customer: ErpCustomerRespVO | undefined]
}>()
const modelValue = defineModel<number>() // 客户编号

const customerList = ref<(ErpCustomerRespVO & { disabled: boolean })[]>([])

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    customerList.value.find((item) => item.id === value)
  )
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return customerList.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  customerList.value = buildStatusOptions(await getSimpleCustomerList())
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :clearable="clearable"
    :placeholder="placeholder"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="item in customerList"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
