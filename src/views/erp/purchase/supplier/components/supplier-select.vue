<!-- 供应商选择器：只列启用供应商 -->
<script lang="ts" setup>
import type { ErpSupplierRespVO } from '@/api/erp/purchase/supplier'

import { getSimpleSupplierList } from '@/api/erp/purchase/supplier'

defineOptions({ name: 'ErpSupplierSelect', inheritAttrs: false })

withDefaults(
  defineProps<{
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    clearable: true,
    placeholder: '请选择供应商'
  }
)
const emit = defineEmits<{
  change: [supplier: ErpSupplierRespVO | undefined]
}>()
const modelValue = defineModel<number>() // 供应商编号

const supplierList = ref<ErpSupplierRespVO[]>([])

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    supplierList.value.find((item) => item.id === value)
  )
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return supplierList.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  supplierList.value = await getSimpleSupplierList()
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
    <ElOption v-for="item in supplierList" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
