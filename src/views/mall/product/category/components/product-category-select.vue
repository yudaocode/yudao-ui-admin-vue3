<!-- 商品分类选择组件 -->
<script lang="ts" setup>
import type { ProductCategoryRespVO } from '@/api/mall/product/category'

import { getCategoryList } from '@/api/mall/product/category'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'ProductCategorySelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[] // 选中的编号
    multiple?: boolean // 是否多选
    parentId?: number // 上级分类编号
  }>(),
  {
    multiple: false
  }
)
const emit = defineEmits<{ 'update:modelValue': [value: number | number[]] }>()

const selectCategoryId = computed({
  get: () => props.modelValue,
  set: (val: number | number[]) => {
    emit('update:modelValue', val)
  }
})
const categoryList = ref<ProductCategoryRespVO[]>([])

/** 初始化 */
onMounted(async () => {
  // 加载商品分类树
  const data = await getCategoryList({ parentId: props.parentId })
  categoryList.value = handleTree(data, 'id', 'parentId')
})
</script>

<template>
  <el-tree-select
    v-model="selectCategoryId"
    :data="categoryList"
    :props="defaultProps"
    :multiple="multiple"
    :show-checkbox="multiple"
    class="w-1/1"
    node-key="id"
    placeholder="请选择商品分类"
  />
</template>
