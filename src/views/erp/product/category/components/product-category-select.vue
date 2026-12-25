<!-- ERP 产品分类选择器：停用项不可选 -->
<script lang="ts" setup>
import type { ErpProductCategoryRespVO } from '@/api/erp/product/category'

import { getSimpleProductCategoryList } from '@/api/erp/product/category'
import { buildStatusOptions } from '@/utils/format'
import { defaultProps, findNode, handleTree } from '@/utils/tree'

defineOptions({ name: 'ErpProductCategorySelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options?: ErpProductCategoryRespVO[] // 父级已加载的产品分类树，传入后（含空数组）不再自查
    placeholder?: string
  }>(),
  {
    placeholder: '请选择产品分类'
  }
)
const modelValue = defineModel<number>() // 产品分类编号

const loadedTree = ref<ErpProductCategoryRespVO[]>([]) // 未传 options 时查询的产品分类树
const treeData = computed(() => props.options ?? loadedTree.value)

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return findNode<ErpProductCategoryRespVO>(treeData.value, (node) => node.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  loadedTree.value = handleTree(buildStatusOptions(await getSimpleProductCategoryList()))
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
