<!-- 产品选择器组件 -->
<script setup lang="ts">
import { getSimpleProductList } from '@/api/iot/product/product'
import { DICT_TYPE } from '@/utils/constants'

defineOptions({ name: 'ProductSelector' })

defineProps<{
  modelValue?: number // 产品编号
}>()
const emit = defineEmits<{
  'update:modelValue': [value?: number]
  change: [value?: number]
}>()

const productLoading = ref(false)
const productList = ref<any[]>([])

/** 处理产品选择变化 */
function handleChange(value?: number) {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 加载产品列表 */
async function getProductList() {
  try {
    productLoading.value = true
    const res = await getSimpleProductList()
    productList.value = res || []
  } catch (error) {
    console.error('获取产品列表失败:', error)
    productList.value = []
  } finally {
    productLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getProductList()
})
</script>

<template>
  <el-select
    :model-value="modelValue"
    @update:model-value="handleChange"
    placeholder="请选择产品"
    filterable
    clearable
    class="w-full"
    :loading="productLoading"
  >
    <el-option
      v-for="product in productList"
      :key="product.id"
      :label="product.name"
      :value="product.id"
    >
      <div class="flex items-center justify-between w-full py-4px">
        <div class="flex-1">
          <div class="text-14px font-500 text-[var(--el-text-color-primary)] mb-2px">
            {{ product.name }}
          </div>
          <div class="text-12px text-[var(--el-text-color-secondary)]">
            {{ product.productKey }}
          </div>
        </div>
        <DictTag :type="DICT_TYPE.IOT_PRODUCT_STATUS" :value="product.status" />
      </div>
    </el-option>
  </el-select>
</template>
