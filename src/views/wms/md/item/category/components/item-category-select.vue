<!-- 商品分类选择器 -->
<script lang="ts" setup>
import type { WmsItemCategoryRespVO } from '@/api/wms/md/item/category'

import { getSimpleItemCategoryList } from '@/api/wms/md/item/category'
import { buildStatusOptions } from '@/utils/format'
import { defaultProps, findNode, handleTree } from '@/utils/tree'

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
  const data = buildStatusOptions(await getSimpleItemCategoryList())
  categoryTree.value = handleTree(data, 'id', 'parentId')
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return findNode<WmsItemCategoryRespVO>(categoryTree.value, (node) => node.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(getCategoryTree)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTreeSelect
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
