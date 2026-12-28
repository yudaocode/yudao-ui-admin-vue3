<!-- 左侧的分类树，用于筛选右侧列表 -->
<script lang="ts" setup>
import type { TreeInstance } from 'element-plus'

import { getSimpleCategoryList } from '@/api/exam/category'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'ExamCategoryTree' })

const props = defineProps<{
  type: number // 分类类型，参见 ExamCategoryTypeEnum 枚举
}>()
const emit = defineEmits<{ change: [categoryId: number | undefined] }>()

const treeRef = ref<TreeInstance>()
const treeData = ref<Tree[]>([])
const filterText = ref('')
let currentNodeId: number | undefined // 当前选中的分类编号

/** 按名称过滤 */
function filterNode(name: string, data: Recordable) {
  return !name || data.name.includes(name)
}

/** 选中分类；再次点击已选中的分类时取消选中，回到查询全部 */
function handleNodeClick(data: Recordable) {
  if (currentNodeId === data.id) {
    treeRef.value?.setCurrentKey(undefined)
    currentNodeId = undefined
    emit('change', undefined)
  } else {
    currentNodeId = data.id
    emit('change', data.id)
  }
}

/** 清空选中状态与搜索条件 */
function reset() {
  currentNodeId = undefined
  filterText.value = ''
  treeRef.value?.setCurrentKey(undefined)
}

watch(filterText, (value) => treeRef.value?.filter(value))

/** 初始化 */
onMounted(async () => {
  treeData.value = handleTree(await getSimpleCategoryList(props.type))
})

/** 供父组件清空选中状态 */
defineExpose({ reset })
</script>

<template>
  <div>
    <ElInput v-model="filterText" class="mb-10px" clearable placeholder="请输入分类名称">
      <template #prefix>
        <Icon icon="ep:search" />
      </template>
    </ElInput>
    <ElTree
      ref="treeRef"
      :data="treeData"
      :expand-on-click-node="false"
      :filter-node-method="filterNode"
      :props="defaultProps"
      default-expand-all
      highlight-current
      node-key="id"
      @node-click="handleNodeClick"
    />
  </div>
</template>
