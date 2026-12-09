<!-- 商品分类树 -->
<script lang="ts" setup>
import type { ElTree } from 'element-plus'

import type { WmsItemCategoryRespVO } from '@/api/wms/md/item/category'

import { getSimpleItemCategoryList } from '@/api/wms/md/item/category'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'WmsItemCategoryTree' })

withDefaults(
  defineProps<{
    filterPlaceholder?: string // 搜索输入框占位文字
  }>(),
  {
    filterPlaceholder: '请输入分类名称'
  }
)

const emit = defineEmits<{
  'node-click': [categoryId: number | undefined]
}>()

const filterText = ref('') // 过滤关键字
const categoryList = ref<WmsItemCategoryRespVO[]>([])
const treeRef = ref<InstanceType<typeof ElTree>>()
let currentNodeId: number | null = null // 当前选中的节点编号

/** 加载商品分类树 */
async function loadTree() {
  const data = await getSimpleItemCategoryList()
  categoryList.value = handleTree(data, 'id', 'parentId')
}

/** 基于名字过滤 */
function filterNode(name: string, data: WmsItemCategoryRespVO) {
  if (!name) return true
  return !!data.name?.includes(name)
}

/** 处理节点点击：支持点击同一节点取消选中 */
function handleNodeClick(row: WmsItemCategoryRespVO) {
  if (currentNodeId === row.id) {
    treeRef.value?.setCurrentKey(undefined)
    currentNodeId = null
    emit('node-click', undefined)
  } else {
    currentNodeId = row.id!
    emit('node-click', row.id)
  }
}

/** 清空选中状态 */
function reset() {
  currentNodeId = null
  filterText.value = ''
  treeRef.value?.setCurrentKey(undefined)
}

/** 设置当前选中分类 */
function setCurrent(categoryId: number) {
  treeRef.value?.setCurrentKey(categoryId)
}

watch(filterText, (val) => {
  treeRef.value?.filter(val)
})

defineExpose({ reset, setCurrent })

/** 初始化 */
onMounted(async () => {
  await loadTree()
})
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
        :data="categoryList"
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
