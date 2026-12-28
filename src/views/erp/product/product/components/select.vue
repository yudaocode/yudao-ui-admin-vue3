<!-- 产品选择器：停用产品置底且不可选，父级已加载列表时通过 options 共用 -->
<script lang="ts" setup>
import type { ErpProductRespVO } from '@/api/erp/product/product'

import { getSimpleProductList } from '@/api/erp/product/product'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'ErpProductSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options?: ErpProductRespVO[] // 父级已加载的产品列表，传入（含空数组）时不再自行请求
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    options: undefined,
    clearable: true,
    placeholder: '请选择产品'
  }
)
const emit = defineEmits<{
  change: [product: ErpProductRespVO | undefined]
}>()
const modelValue = defineModel<number>() // 产品编号

const productList = ref<ErpProductRespVO[]>([])
const productOptions = computed(() => buildStatusOptions(props.options ?? productList.value))

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    productOptions.value.find((item) => item.id === value)
  )
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return productOptions.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  productList.value = await getSimpleProductList()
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
      v-for="item in productOptions"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
