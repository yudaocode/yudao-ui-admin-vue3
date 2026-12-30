<!-- 商品品牌选择器 -->
<script lang="ts" setup>
import type { WmsItemBrandRespVO } from '@/api/wms/md/item/brand'

import { getSimpleItemBrandList } from '@/api/wms/md/item/brand'

defineOptions({ name: 'WmsItemBrandSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    placeholder: '请选择商品品牌'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [brand: WmsItemBrandRespVO | undefined]
}>()

const brandList = ref<WmsItemBrandRespVO[]>([])
const filteredList = ref<WmsItemBrandRespVO[]>([])

const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 前端过滤 */
function handleFilter(query: string) {
  if (!query) {
    filteredList.value = brandList.value
    return
  }
  const keyword = query.toLowerCase()
  filteredList.value = brandList.value.filter((brand) =>
    brand.name?.toLowerCase().includes(keyword)
  )
}

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    brandList.value.find((brand) => brand.id === value)
  )
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return brandList.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  brandList.value = await getSimpleItemBrandList()
  filteredList.value = brandList.value
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :filter-method="handleFilter"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="brand in filteredList"
      :key="brand.id!"
      :label="brand.name"
      :value="brand.id!"
    />
  </ElSelect>
</template>
