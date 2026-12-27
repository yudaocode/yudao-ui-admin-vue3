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

/** 按名称过滤 */
function filterNode(name: string, data: Recordable) {
  return !name || data.name.includes(name)
}

/** 选中分类；0 表示全部 */
function handleNodeClick(data: Recordable) {
  emit('change', data.id || undefined)
}

watch(filterText, (value) => treeRef.value?.filter(value))

/** 初始化 */
onMounted(async () => {
  const data = await getSimpleCategoryList(props.type)
  treeData.value = [{ id: 0, name: '全部分类', children: handleTree(data) }] as unknown as Tree[]
  await nextTick()
  treeRef.value?.setCurrentKey(0)
})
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
