<!-- 产品下拉选择器组件 -->
<script setup lang="ts">
import { getSimpleProductList } from '@/api/iot/product/product'

defineOptions({ name: 'ProductSelect' })

const props = defineProps<{
  modelValue?: number
  deviceType?: number // 设备类型过滤
}>()
const emit = defineEmits<{
  'update:modelValue': [value?: number]
  change: [value?: number]
}>()

const loading = ref(false)
const productList = ref<any[]>([])

/** 处理选择变化 */
function handleChange(value?: number) {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 加载产品列表 */
async function getProductList() {
  try {
    loading.value = true
    const res = await getSimpleProductList(props.deviceType)
    productList.value = res || []
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return productList.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(getProductList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    @update:model-value="handleChange"
    placeholder="请选择产品"
    filterable
    clearable
    class="w-full"
    :loading="loading"
  >
    <ElOption
      v-for="product in productList"
      :key="product.id"
      :label="product.name"
      :value="product.id"
    />
  </ElSelect>
</template>
