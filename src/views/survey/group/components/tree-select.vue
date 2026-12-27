<script setup lang="ts">
import type { TreeInstance } from 'element-plus'

import type { SurveyGroupRespVO } from '@/api/survey/group'

import { getSimpleSurveyGroupList } from '@/api/survey/group'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'SurveyGroupTreeSelect' })

const props = withDefaults(
  defineProps<{
    filterPlaceholder?: string // 搜索输入框占位文字
    showUngrouped?: boolean // 是否展示「未分组」节点，编号为 0
  }>(),
  {
    filterPlaceholder: '请输入分组名称',
    showUngrouped: true
  }
)

const emit = defineEmits<{
  'node-click': [groupId: number | undefined] // 点击节点；取消选中或选中的分组已删除时为 undefined
}>()

const filterText = ref('')
const groupList = ref<SurveyGroupRespVO[]>([])
const treeData = computed(() =>
  props.showUngrouped ? [{ id: 0, name: '未分组' }, ...groupList.value] : groupList.value
)
const treeRef = ref<TreeInstance>()
let currentGroupId: number | undefined

/** 加载分组树 */
async function loadTree() {
  const data = await getSimpleSurveyGroupList()
  groupList.value = handleTree(data)
}

/** 重新加载分组树，保留搜索与选中状态 */
async function reload() {
  await loadTree()
  await nextTick()
  treeRef.value?.filter(filterText.value)
  // 选中的分组已删除，取消选中
  if (currentGroupId !== undefined && !treeRef.value?.getNode(currentGroupId)) {
    setCurrent(undefined)
    emit('node-click', undefined)
  }
}

/** 基于名字过滤 */
function filterNode(name: string, data: { [key: string]: any }) {
  if (!name) {
    return true
  }
  return data.name.includes(name)
}

/** 处理节点点击：支持点击同一节点取消选中 */
function handleNodeClick(row: { [key: string]: any }) {
  const groupId = currentGroupId === row.id ? undefined : row.id
  setCurrent(groupId)
  emit('node-click', groupId)
}

/** 清空搜索与选中状态 */
function reset() {
  filterText.value = ''
  setCurrent(undefined)
}

/** 设置当前选中的分组 */
function setCurrent(groupId: number | undefined) {
  currentGroupId = groupId
  treeRef.value?.setCurrentKey(groupId)
}

watch(filterText, (val) => {
  treeRef.value?.filter(val)
})

/** 初始化 */
onMounted(loadTree)

defineExpose({ reload, reset, setCurrent })
</script>

<template>
  <div class="h-full">
    <ElInput v-model="filterText" class="p-[15px]" clearable :placeholder="filterPlaceholder">
      <template #prefix>
        <Icon icon="ep:search" />
      </template>
    </ElInput>
    <ElScrollbar class="!h-[calc(100%-32px-30px)]">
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
    </ElScrollbar>
  </div>
</template>
