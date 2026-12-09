<script setup lang="ts">
import type { TreeInstance } from 'element-plus'

import { getSimpleDeptList } from '@/api/system/dept'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'DeptTreeSelect' })

withDefaults(
  defineProps<{
    filterPlaceholder?: string // 搜索输入框占位文字
  }>(),
  {
    filterPlaceholder: '请输入部门名称'
  }
)

const emit = defineEmits<{
  'node-click': [deptId: number | undefined] // 点击节点；再次点击同一节点取消选中时为 undefined
}>()

const filterText = ref('') // 过滤关键字
const deptList = ref<Tree[]>([])
const treeRef = ref<TreeInstance>()
let currentNodeId: number | null = null // 当前选中的节点编号

/** 加载部门树 */
async function loadTree() {
  const data = await getSimpleDeptList()
  deptList.value = handleTree(data)
}

/** 基于名字过滤 */
function filterNode(name: string, data: Tree) {
  if (!name) return true
  return data.name.includes(name)
}

/** 处理节点点击：支持点击同一节点取消选中 */
function handleNodeClick(row: { [key: string]: any }) {
  if (currentNodeId === row.id) {
    // 再次点击同一节点 → 取消选中
    treeRef.value?.setCurrentKey(undefined)
    currentNodeId = null
    emit('node-click', undefined)
  } else {
    // 选中新节点
    currentNodeId = row.id
    emit('node-click', row.id)
  }
}

/** 清空选中状态 */
function reset() {
  currentNodeId = null
  filterText.value = ''
  treeRef.value?.setCurrentKey(undefined)
}

/** 设置当前选中的部门 */
function setCurrent(deptId: number) {
  treeRef.value?.setCurrentKey(deptId)
}

watch(filterText, (val) => {
  treeRef.value?.filter(val)
})

/** 初始化 */
onMounted(loadTree)

defineExpose({ reset, setCurrent })
</script>

<template>
  <div class="h-full">
    <el-input v-model="filterText" class="p-[15px]" clearable :placeholder="filterPlaceholder">
      <template #prefix>
        <Icon icon="ep:search" />
      </template>
    </el-input>
    <el-scrollbar class="!h-[calc(100%-32px-30px)]">
      <el-tree
        ref="treeRef"
        :data="deptList"
        :expand-on-click-node="false"
        :filter-node-method="filterNode"
        :props="defaultProps"
        default-expand-all
        highlight-current
        node-key="id"
        @node-click="handleNodeClick"
      />
    </el-scrollbar>
  </div>
</template>
