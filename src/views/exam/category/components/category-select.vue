<!-- 分类、知识点选择器 -->
<script lang="ts" setup>
// TODO @AI：是不是应该叫 select 组件噢？
import type { ExamCategoryRespVO } from '@/api/exam/category'

import { getSimpleCategoryList } from '@/api/exam/category'
import { CommonStatusEnum } from '@/utils/constants'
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
    clearToZero?: boolean // 清空时是否回写 0；表单用 0 表示未分类，搜索栏传 false，清空为 undefined 表示全部
  }>(),
  {
    placeholder: '请选择分类',
    clearable: true,
    rootName: undefined,
    disabledId: undefined,
    clearToZero: true
  }
)

const modelValue = defineModel<number>() // 分类编号

const list = ref<ExamCategoryRespVO[]>([])
const selectValue = computed({
  // 0 表示未分类；没有顶级节点时，不展示为数字
  get: () => (modelValue.value === 0 && !props.rootName ? undefined : modelValue.value),
  set: (value) => (modelValue.value = value ?? (props.clearToZero ? 0 : undefined))
})
const treeData = computed(() => {
  const nodes = handleTree<CategoryTreeNode>(list.value.map((item) => ({ ...item })))
  const tree = buildStatusTree(nodes)
  return props.rootName ? [{ id: 0, name: props.rootName, children: tree }] : tree
})

/**
 * 标记不可选的分类，并把同级停用的分类置底
 *
 * 自身或上级停用的分类只用于回显，保存时由后端校验启用；指定分类与它的下级禁用，避免形成循环
 */
function buildStatusTree(
  nodes: CategoryTreeNode[],
  parentStopped = false,
  parentDisabled = false
): CategoryTreeNode[] {
  nodes.forEach((node) => {
    const stopped = parentStopped || node.status === CommonStatusEnum.DISABLE
    node.disabled = stopped || parentDisabled || node.id === props.disabledId
    node.children = node.children && buildStatusTree(node.children, stopped, node.disabled)
  })
  // 启用在前，停用置底；组内保持原顺序
  return [
    ...nodes.filter((node) => node.status !== CommonStatusEnum.DISABLE),
    ...nodes.filter((node) => node.status === CommonStatusEnum.DISABLE)
  ]
}

/** 加载分类；包含停用的分类，保证历史数据可以回显名称 */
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
