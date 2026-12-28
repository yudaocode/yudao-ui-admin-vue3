<!-- 课程分类筛选树 -->
<script lang="ts" setup>
import type { TreeInstance } from 'element-plus'

import type { LmsCategoryRespVO } from '@/api/lms/category'

import { getSimpleCategoryList } from '@/api/lms/category'
import { CommonStatusEnum } from '@/utils/constants'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'LmsCategoryTreeSelect' })

withDefaults(
  defineProps<{
    filterPlaceholder?: string // 搜索输入框占位文字
  }>(),
  {
    filterPlaceholder: '请输入分类名称'
  }
)

const emit = defineEmits<{
  'node-click': [categoryId: number | undefined] // 点击节点；再次点击同一节点取消选中时为 undefined
}>()

const filterText = ref('')
const categoryTree = ref<LmsCategoryRespVO[]>([])
const treeRef = ref<TreeInstance>()
let currentNodeId: number | undefined

/** 加载课程分类树 */
async function loadTree() {
  const data = await getSimpleCategoryList()
  categoryTree.value = handleTree(data)
}

/** 按名称过滤 */
function filterNode(name: string, data: Record<string, any>) {
  return !name || data.name.includes(name)
}

/** 点击分类；再次点击同一分类时取消选中 */
function handleNodeClick(data: LmsCategoryRespVO) {
  currentNodeId = currentNodeId === data.id ? undefined : data.id
  treeRef.value?.setCurrentKey(currentNodeId)
  emit('node-click', currentNodeId)
}

/** 清空选中状态 */
function reset() {
  currentNodeId = undefined
  filterText.value = ''
  treeRef.value?.setCurrentKey(undefined)
}

/** 设置当前选中的分类 */
function setCurrent(categoryId: number) {
  currentNodeId = categoryId
  treeRef.value?.setCurrentKey(categoryId)
}

watch(filterText, (value) => treeRef.value?.filter(value))

/** 初始化 */
onMounted(loadTree)

defineExpose({ reset, setCurrent })
</script>

<template>
  <div class="h-full">
    <ElInput v-model="filterText" :placeholder="filterPlaceholder" class="p-[15px]" clearable>
      <template #prefix>
        <Icon icon="ep:search" />
      </template>
    </ElInput>
    <ElScrollbar class="!h-[calc(100%-32px-30px)]">
      <ElTree
        ref="treeRef"
        :data="categoryTree"
        :expand-on-click-node="false"
        :filter-node-method="filterNode"
        :props="defaultProps"
        default-expand-all
        highlight-current
        node-key="id"
        @node-click="handleNodeClick"
      >
        <template #default="{ data }">
          <span
            :class="{
              'text-[var(--el-text-color-disabled)]': data.status !== CommonStatusEnum.ENABLE
            }"
            :title="data.name"
            class="truncate"
          >
            {{ data.name }}{{ data.status === CommonStatusEnum.ENABLE ? '' : '（停用）' }}
          </span>
        </template>
      </ElTree>
    </ElScrollbar>
  </div>
</template>
