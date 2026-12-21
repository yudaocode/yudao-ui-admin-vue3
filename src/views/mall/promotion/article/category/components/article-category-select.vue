<script lang="ts" setup>
import type { ArticleCategorySimpleRespVO } from '@/api/mall/promotion/article-category'

import { getSimpleArticleCategoryList } from '@/api/mall/promotion/article-category'

defineOptions({ name: 'PromotionArticleCategorySelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
  }>(),
  {
    placeholder: '请选择文章分类'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const categoryList = ref<ArticleCategorySimpleRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  categoryList.value = await getSimpleArticleCategoryList()
})
</script>

<template>
  <el-select v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" class="w-1/1">
    <el-option
      v-for="category in categoryList"
      :key="category.id"
      :label="category.name"
      :value="category.id"
    />
  </el-select>
</template>
