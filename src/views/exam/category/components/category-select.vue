<!-- 分类、知识点选择器 -->
<script lang="ts" setup>
import type { ExamCategoryRespVO } from '@/api/exam/category'

import { getSimpleCategoryList } from '@/api/exam/category'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'ExamCategorySelect' })

/** 分类树节点 */
interface CategoryTreeNode extends ExamCategoryRespVO {
  children?: CategoryTreeNode[] // 下级分类
  disabled?: boolean // 是否禁用
}

const props = withDefaults(
  defineProps<{
    type: number // 分类类型，参见 ExamCategoryTypeEnum 枚举
    placeholder?: string // 占位文字
    clearable?: boolean // 是否可以清空
    rootName?: string // 顶级节点名称；不传时，不展示顶级节点
    disabledId?: number // 禁用的分类编号，包含它的全部下级
  }>(),
  {
    placeholder: '请选择分类',
    clearable: true,
    rootName: undefined,
    disabledId: undefined
  }
)

const modelValue = defineModel<number>() // 分类编号

const list = ref<ExamCategoryRespVO[]>([])
const selectValue = computed({
  // 0 表示未分类；没有顶级节点时，不展示为数字
  get: () => (modelValue.value === 0 && !props.rootName ? undefined : modelValue.value),
  set: (value) => (modelValue.value = value ?? 0)
})
const treeData = computed(() => {
  const tree = handleTree<CategoryTreeNode>(list.value.map((item) => ({ ...item })))
  disableNode(tree, false)
  return props.rootName ? [{ id: 0, name: props.rootName, children: tree }] : tree
})

/** 禁用指定分类与它的下级，避免形成循环 */
function disableNode(nodes: CategoryTreeNode[], parentDisabled: boolean) {
  nodes.forEach((node) => {
    node.disabled = parentDisabled || node.id === props.disabledId
    disableNode(node.children ?? [], node.disabled)
  })
}

/** 加载分类 */
async function loadList() {
  list.value = await getSimpleCategoryList(props.type)
}

watch(() => props.type, loadList, { immediate: true })
</script>

<template>
  <ElTreeSelect
    v-model="selectValue"
    :data="treeData"
    :props="{ ...defaultProps, disabled: 'disabled' }"
    :placeholder="placeholder"
    :clearable="clearable"
    :render-after-expand="false"
    check-strictly
    default-expand-all
    filterable
    node-key="id"
  />
</template>
