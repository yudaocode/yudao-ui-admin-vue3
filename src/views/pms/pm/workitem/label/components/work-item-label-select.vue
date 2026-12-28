<script lang="ts" setup>
import type { PmsWorkItemLabelRespVO } from '@/api/pms/pm/workitem/label'

import { getWorkItemLabelList } from '@/api/pms/pm/workitem/label'

defineOptions({ name: 'PmsWorkItemLabelSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number[]
    placeholder?: string
  }>(),
  { placeholder: '请选择标签' }
)
const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const loading = ref(false)
const labelList = ref<PmsWorkItemLabelRespVO[]>([])

/** 加载标签选项 */
async function loadLabelList() {
  loading.value = true
  try {
    labelList.value = await getWorkItemLabelList()
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number[]) {
  const ids = (arguments.length > 0 ? value : props.modelValue) ?? []
  return ids
    .map((id) => labelList.value.find((label) => label.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(loadLabelList)

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, getWorkItemLabelList: loadLabelList })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    clearable
    collapse-tags
    filterable
    :loading="loading"
    multiple
    :placeholder="placeholder"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElOption v-for="label in labelList" :key="label.id" :label="label.name" :value="label.id!" />
  </ElSelect>
</template>
