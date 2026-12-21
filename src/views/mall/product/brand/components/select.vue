<!-- 商品品牌选择器 -->
<script lang="ts" setup>
import type { ProductBrandSimpleRespVO } from '@/api/mall/product/brand'

import { getSimpleBrandList } from '@/api/mall/product/brand'

defineOptions({ name: 'ProductBrandSelect', inheritAttrs: false })

withDefaults(
  defineProps<{
    placeholder?: string
  }>(),
  {
    placeholder: '请选择商品品牌'
  }
)
const modelValue = defineModel<number>() // 品牌编号

const list = ref<ProductBrandSimpleRespVO[]>([])

/** 加载品牌选项 */
async function refresh() {
  list.value = await getSimpleBrandList()
}

/** 初始化 */
onMounted(refresh)

/** 供父组件刷新品牌选项 */
defineExpose({ refresh })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
