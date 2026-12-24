<!-- 设备类型选择器：树形下拉，只允许选择叶节点 -->
<script lang="ts" setup>
import type { MesDvMachineryTypeRespVO } from '@/api/mes/dv/machinery/type'

import { getSimpleMachineryTypeList } from '@/api/mes/dv/machinery/type'
import { buildStatusOptions } from '@/utils/format'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'DvMachineryTypeSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    disabled?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    placeholder: '请选择设备类型'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: MesDvMachineryTypeRespVO | undefined]
}>()

const allList = ref<MesDvMachineryTypeRespVO[]>([])
const treeData = ref<any[]>([])
const selectedItem = ref<MesDvMachineryTypeRespVO | undefined>() // 当前选中的分类对象（用于 tooltip 展示）

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 回传选中的设备类型 */
function handleChange(val: number | undefined) {
  const item = allList.value.find((o) => o.id === val)
  selectedItem.value = item
  emit('change', item)
}

/** 递归将有子节点的分支节点标记为 disabled */
function markParentsDisabled(nodes: any[]): any[] {
  return nodes.map((node) => {
    if (node.children?.length) {
      return {
        ...node,
        disabled: true,
        children: markParentsDisabled(node.children)
      }
    }
    return node
  })
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return allList.value.find((item) => item.id === id)?.name ?? ''
}

watch(
  () => props.modelValue,
  (val) => {
    if (val == null) {
      selectedItem.value = undefined
      return
    }
    if (selectedItem.value?.id !== val && allList.value.length > 0) {
      selectedItem.value = allList.value.find((o) => o.id === val)
    }
  }
)

/** 初始化 */
onMounted(async () => {
  allList.value = await getSimpleMachineryTypeList()
  treeData.value = markParentsDisabled(handleTree(buildStatusOptions(allList.value)))
  // 列表加载完成后，回显 selectedItem
  if (props.modelValue != null) {
    selectedItem.value = allList.value.find((o) => o.id === props.modelValue)
  }
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTooltip :disabled="!selectedItem" placement="top" :show-after="500">
    <template #content>
      <div v-if="selectedItem" class="leading-6">
        <div>编码：{{ selectedItem.code }}</div>
        <div>名称：{{ selectedItem.name }}</div>
        <div>备注：{{ selectedItem.remark }}</div>
      </div>
    </template>
    <ElTreeSelect
      v-bind="$attrs"
      v-model="selectValue"
      :data="treeData"
      :props="defaultProps"
      :placeholder="placeholder"
      :disabled="disabled"
      check-strictly
      default-expand-all
      filterable
      class="!w-1/1"
      @change="handleChange"
    />
  </ElTooltip>
</template>
