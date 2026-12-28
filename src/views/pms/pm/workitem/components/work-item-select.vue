<script lang="ts" setup>
import type { PmsWorkItemRespVO } from '@/api/pms/pm/workitem'

import { getWorkItemPage } from '@/api/pms/pm/workitem'
import { getAllPageItems } from '@/utils'

defineOptions({ name: 'PmsWorkItemSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    projectId: number
    type: number
    excludeId?: number
    placeholder?: string
  }>(),
  { placeholder: '请选择工作项' }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const loading = ref(false)
const workItemList = ref<PmsWorkItemRespVO[]>([])

/** 加载工作项选项 */
async function loadWorkItemList() {
  loading.value = true
  try {
    const list = await getAllPageItems<PmsWorkItemRespVO>((pageNo, pageSize) => {
      const params = {
        pageNo,
        pageSize,
        projectId: props.projectId,
        type: props.type
      }
      return getWorkItemPage(params)
    })
    workItemList.value = list.filter((workItem) => workItem.id !== props.excludeId)
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  const item = workItemList.value.find((option) => option.id === id)
  return item ? `#${item.serialNumber} ${item.name}` : ''
}

watch(() => [props.projectId, props.type, props.excludeId], loadWorkItemList, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    clearable
    filterable
    :loading="loading"
    :placeholder="placeholder"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElOption
      v-for="workItem in workItemList"
      :key="workItem.id"
      :label="`#${workItem.serialNumber} ${workItem.name}`"
      :value="workItem.id!"
    />
  </ElSelect>
</template>
