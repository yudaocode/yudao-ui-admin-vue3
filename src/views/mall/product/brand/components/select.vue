<!-- 商品品牌选择器 -->
<script lang="ts" setup>
import type { ProductBrandSimpleRespVO } from '@/api/mall/product/brand'

import { getSimpleBrandList } from '@/api/mall/product/brand'
import { buildStatusOptions } from '@/utils/format'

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

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return list.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(refresh)

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, refresh })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption
      v-for="item in buildStatusOptions(list)"
      :key="item.id"
      :disabled="item.disabled"
      :label="item.name"
      :value="item.id"
    />
  </ElSelect>
</template>
