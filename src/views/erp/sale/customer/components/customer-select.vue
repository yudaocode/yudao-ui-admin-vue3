<!-- 客户选择器：只列启用客户 -->
<script lang="ts" setup>
import type { ErpCustomerRespVO } from '@/api/erp/sale/customer'

import { getSimpleCustomerList } from '@/api/erp/sale/customer'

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

const customerList = ref<ErpCustomerRespVO[]>([])

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    customerList.value.find((item) => item.id === value)
  )
}

/** 初始化 */
onMounted(async () => {
  customerList.value = await getSimpleCustomerList()
})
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
    <ElOption v-for="item in customerList" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
