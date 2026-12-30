<!-- 商品分类选择组件 -->
<script lang="ts" setup>
import type { ProductCategoryRespVO } from '@/api/mall/product/category'

import { getCategoryList } from '@/api/mall/product/category'
import { defaultProps, findNode, handleTree } from '@/utils/tree'

defineOptions({ name: 'ProductCategorySelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[] // 选中的编号
    multiple?: boolean // 是否多选
    options?: ProductCategoryRespVO[] // 父级已加载的商品分类树，传入后（含空数组）不再自查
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
const loadedTree = ref<ProductCategoryRespVO[]>([]) // 未传 options 时查询的商品分类树
const categoryList = computed(() => props.options ?? loadedTree.value)

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map(
      (id) => findNode<ProductCategoryRespVO>(categoryList.value, (node) => node.id === id)?.name
    )
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  // 加载商品分类树
  const data = await getCategoryList({ parentId: props.parentId })
  loadedTree.value = handleTree(data, 'id', 'parentId')
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTreeSelect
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
