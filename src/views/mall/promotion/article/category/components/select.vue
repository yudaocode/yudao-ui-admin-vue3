<script lang="ts" setup>
import type { ArticleCategorySimpleRespVO } from '@/api/mall/promotion/article-category'

import { getSimpleArticleCategoryList } from '@/api/mall/promotion/article-category'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'PromotionArticleCategorySelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    options?: ArticleCategorySimpleRespVO[] // 父级已加载的选项，传入后（含空数组）不再自查
    placeholder?: string
  }>(),
  {
    placeholder: '请选择文章分类'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const simpleList = ref<ArticleCategorySimpleRespVO[]>([]) // 组件自查的选项
const categoryList = computed(() => props.options ?? simpleList.value)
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
  if (props.options !== undefined) {
    return
  }
  simpleList.value = await getSimpleArticleCategoryList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" class="w-1/1">
    <ElOption
      v-for="category in buildStatusOptions(categoryList)"
      :key="category.id"
      :disabled="category.disabled"
      :label="category.name"
      :value="category.id"
    />
  </ElSelect>
</template>
