<!--
  MES 设备类型树面板

  功能：加载设备类型树 + 关键字过滤 + 点击节点通知父组件
  用法：<MachineryTypeTree @node-click="handleTypeClick" />
  说明：
    - 组件 mount 后自动加载数据，也可通过 ref 调用 loadTree() 手动刷新
    - 支持 toggle：点击已选中节点会取消选中（emit undefined）
  Events:
    nodeClick(data: MesDvMachineryTypeRespVO | undefined) — 点击树节点时触发；取消选中时为 undefined
  Expose:
    loadTree() — 手动刷新分类树
    clearCurrent() — 清除当前选中节点高亮
    reset() — 重置整个树状态（清高亮 + 清搜索词）
-->
<script lang="ts" setup>
import type { TreeInstance } from 'element-plus'

import type { MesDvMachineryTypeRespVO } from '@/api/mes/dv/machinery/type'

import { Search as iconSearch } from '@element-plus/icons-vue'

import { getSimpleMachineryTypeList } from '@/api/mes/dv/machinery/type'
import { CommonStatusEnum } from '@/utils/constants'
import { handleTree } from '@/utils/tree'

defineOptions({ name: 'MachineryTypeTree' })

const emit = defineEmits<{
  nodeClick: [data: MesDvMachineryTypeRespVO | undefined]
}>()

const treeRef = ref<TreeInstance>()
const filterText = ref('')
const treeData = ref<MesDvMachineryTypeRespVO[]>([])
const treeProps = { children: 'children', label: 'name' }
let currentNodeId: number | undefined // 当前选中节点 ID（用于 toggle 判断）

/** 过滤树节点（按名称匹配） */
function filterNode(value: string, data: MesDvMachineryTypeRespVO) {
  if (!value) {
    return true
  }
  return data.name?.includes(value)
}

watch(filterText, (val) => {
  treeRef.value?.filter(val)
})

/** 点击树节点：支持 toggle（再次点击同一节点取消选中） */
function handleNodeClick(data: MesDvMachineryTypeRespVO) {
  if (currentNodeId === data.id) {
    // 再次点击同一节点：取消选中
    treeRef.value?.setCurrentKey(undefined)
    currentNodeId = undefined
    emit('nodeClick', undefined)
  } else {
    // 选中新节点
    currentNodeId = data.id
    emit('nodeClick', data)
  }
}

/** 加载分类树数据 */
async function loadTree() {
  // 筛选树只展示启用的类型
  const list = await getSimpleMachineryTypeList(CommonStatusEnum.ENABLE)
  treeData.value = handleTree(list)
}

/** 清除当前选中节点高亮 */
function clearCurrent() {
  treeRef.value?.setCurrentKey(undefined)
  currentNodeId = undefined
}

/** 重置整个树状态（清高亮 + 清搜索词） */
function reset() {
  clearCurrent()
  filterText.value = ''
}

/** 初始化 */
onMounted(loadTree)

defineExpose({ loadTree, clearCurrent, reset })
</script>

<template>
  <ElInput
    v-model="filterText"
    placeholder="搜索分类"
    clearable
    class="mb-12px"
    :prefix-icon="iconSearch"
  />
  <ElTree
    ref="treeRef"
    :data="treeData"
    :props="treeProps"
    :expand-on-click-node="false"
    :filter-node-method="filterNode"
    default-expand-all
    highlight-current
    node-key="id"
    @node-click="handleNodeClick"
  />
</template>
