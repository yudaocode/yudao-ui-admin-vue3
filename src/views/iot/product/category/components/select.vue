<script lang="ts" setup>
import type { IotProductCategoryRespVO } from '@/api/iot/product/category'

import { getSimpleProductCategoryList } from '@/api/iot/product/category'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'IotProductCategorySelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
  }>(),
  {
    placeholder: '请选择产品分类'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const categoryList = ref<IotProductCategoryRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return categoryList.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  categoryList.value = await getSimpleProductCategoryList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" class="w-1/1">
    <ElOption
      v-for="category in buildStatusOptions(categoryList)"
      :key="category.id"
      :label="category.name"
      :value="category.id"
      :disabled="category.disabled"
    />
  </ElSelect>
</template>
