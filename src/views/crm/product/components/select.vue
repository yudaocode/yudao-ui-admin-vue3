<!-- CRM 产品选择器 -->
<script lang="ts" setup>
import type { CrmProductRespVO } from '@/api/crm/product'

import { getSimpleProductList } from '@/api/crm/product'

defineOptions({ name: 'CrmProductSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
  }>(),
  {
    placeholder: '请选择产品'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<CrmProductRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return list.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleProductList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
