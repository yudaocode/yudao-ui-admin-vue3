<!-- 问卷分组选择器 -->
<script lang="ts" setup>
import type { SurveyGroupRespVO } from '@/api/survey/group'

import { getSimpleSurveyGroupList } from '@/api/survey/group'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'SurveyGroupSelect' })
const props = defineProps<{
  rootLabel?: string // 虚拟根的名称，编号为 0；未传时不展示虚拟根
}>()
const groupId = defineModel<number | null | undefined>() // 分组编号，清空后为 undefined

const loading = ref(false)
const groups = ref<SurveyGroupRespVO[]>([])
const treeData = computed(() =>
  props.rootLabel ? [{ id: 0, name: props.rootLabel }, ...groups.value] : groups.value
)

/** 加载分组树 */
async function loadGroups() {
  loading.value = true
  try {
    groups.value = handleTree(await getSimpleSurveyGroupList())
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadGroups)

/** 供父组件在分组变化后重新加载 */
defineExpose({ reload: loadGroups })
</script>

<template>
  <ElTreeSelect
    v-model="groupId"
    :data="treeData"
    :loading="loading"
    :props="defaultProps"
    node-key="id"
    check-strictly
    default-expand-all
    placeholder="请选择分组"
  />
</template>
