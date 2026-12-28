<script setup lang="ts">
import type { OaContactCategoryRespVO } from '@/api/oa/contact/category'
import { parseId } from '@/utils'

import { getSimpleContactCategoryList } from '@/api/oa/contact/category'

defineOptions({ name: 'OaContactCategorySelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    categories?: OaContactCategoryRespVO[]
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    placeholder?: string
  }>(),
  { disabled: false, clearable: true, filterable: true, placeholder: '请选择分类' }
)
const emit = defineEmits<{ 'update:modelValue': [value: number | undefined] }>() // 选中分类变更事件
const categoryList = ref<OaContactCategoryRespVO[]>([]) // 分类列表
const loading = ref(false) // 分类加载中

/** 选中变化 */
function handleChange(value: unknown) {
  emit('update:modelValue', parseId(value))
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return (props.categories ?? categoryList.value).find((item) => item.id === id)?.name ?? ''
}

/** 查询分类列表 */
async function getCategoryList() {
  // 已有分类列表时直接复用，避免重复请求
  if (props.categories !== undefined) {
    return
  }
  loading.value = true
  try {
    categoryList.value = await getSimpleContactCategoryList()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getCategoryList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :placeholder="placeholder"
    :loading="loading"
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="category in categories ?? categoryList"
      :key="category.id"
      :label="category.name"
      :value="category.id!"
    />
  </ElSelect>
</template>
