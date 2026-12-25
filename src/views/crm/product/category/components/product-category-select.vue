<!-- CRM 产品分类选择器 -->
<script lang="ts" setup>
import type { CrmProductCategoryRespVO } from '@/api/crm/product/category'

import { getProductCategoryList } from '@/api/crm/product/category'
import { defaultProps, findNode, handleTree } from '@/utils/tree'

defineOptions({ name: 'CrmProductCategorySelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options?: CrmProductCategoryRespVO[] // 父级已加载的产品分类树，传入后（含空数组）不再自查
    placeholder?: string
  }>(),
  {
    placeholder: '请选择产品分类'
  }
)
const modelValue = defineModel<number>() // 产品分类编号

const loadedTree = ref<CrmProductCategoryRespVO[]>([]) // 未传 options 时查询的产品分类树
const treeData = computed(() => props.options ?? loadedTree.value)

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return findNode<CrmProductCategoryRespVO>(treeData.value, (node) => node.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  loadedTree.value = handleTree(await getProductCategoryList({}))
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTreeSelect
    v-bind="$attrs"
    v-model="modelValue"
    :data="treeData"
    :props="defaultProps"
    :placeholder="placeholder"
    node-key="id"
  />
</template>
