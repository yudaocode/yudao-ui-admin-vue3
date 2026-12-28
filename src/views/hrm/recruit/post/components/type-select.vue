<!-- 招聘职位类型选择器：停用项不可选 -->
<script lang="ts" setup>
import type { HrmRecruitPostTypeRespVO } from '@/api/hrm/recruit/post/type'

import { getRecruitPostTypeList } from '@/api/hrm/recruit/post/type'
import { buildStatusOptions } from '@/utils/format'
import { defaultProps, findNode, handleTree } from '@/utils/tree'

defineOptions({ name: 'HrmRecruitPostTypeSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options?: HrmRecruitPostTypeRespVO[] // 父级已加载的职位类型树，传入后（含空数组）不再自查
    placeholder?: string
  }>(),
  {
    placeholder: '请选择职位类型'
  }
)
const modelValue = defineModel<number>() // 职位类型编号

const loadedTree = ref<HrmRecruitPostTypeRespVO[]>([]) // 未传 options 时查询的职位类型树
const treeData = computed(() => props.options ?? loadedTree.value)

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return findNode<HrmRecruitPostTypeRespVO>(treeData.value, (node) => node.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  loadedTree.value = handleTree(buildStatusOptions(await getRecruitPostTypeList()))
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTreeSelect
    v-bind="$attrs"
    v-model="modelValue"
    :data="treeData"
    :props="defaultProps"
    :placeholder="placeholder"
    node-key="id"
  />
</template>
