<!-- 商品分类选择器 -->
<script lang="ts" setup>
import type { WmsItemCategoryRespVO } from '@/api/wms/md/item/category'

import { getSimpleItemCategoryList } from '@/api/wms/md/item/category'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'WmsItemCategorySelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    disabled?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    placeholder: '请选择商品分类'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const categoryTree = ref<WmsItemCategoryRespVO[]>([])

const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 加载商品分类树 */
async function getCategoryTree() {
  const data = await getSimpleItemCategoryList()
  categoryTree.value = handleTree(data, 'id', 'parentId')
}

/** 初始化 */
onMounted(async () => {
  await getCategoryTree()
})
</script>

<template>
  <el-tree-select
    v-bind="$attrs"
    v-model="selectValue"
    :data="categoryTree"
    :disabled="disabled"
    :props="defaultProps"
    check-strictly
    class="w-1/1"
    default-expand-all
    :placeholder="placeholder"
    value-key="id"
  />
</template>
