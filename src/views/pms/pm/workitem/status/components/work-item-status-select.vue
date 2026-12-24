<script lang="ts" setup>
import type { PmsWorkItemStatusRespVO } from '@/api/pms/pm/workitem/status'

import { getWorkItemStatusList } from '@/api/pms/pm/workitem/status'

defineOptions({ name: 'PmsWorkItemStatusSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    projectId?: number // 未传 options 时必填
    workItemType?: number // 未传 options 时必填
    options?: PmsWorkItemStatusRespVO[] // 父级已加载的选项，传入后（含空数组）不再自行查询
    placeholder?: string
  }>(),
  { placeholder: '请选择状态' }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [value: number | undefined]
}>()

const loading = ref(false)
const loadedStatusList = ref<PmsWorkItemStatusRespVO[]>([]) // 组件自行查询的状态
const statusList = computed(() => props.options ?? loadedStatusList.value)

/** 加载状态选项 */
async function loadStatusList() {
  if (props.options !== undefined) {
    return
  }
  loading.value = true
  try {
    loadedStatusList.value = await getWorkItemStatusList(props.projectId!, props.workItemType!)
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return statusList.value.find((item) => item.id === id)?.name ?? ''
}

watch(() => [props.projectId, props.workItemType], loadStatusList, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    :loading="loading"
    :placeholder="placeholder"
    @change="emit('change', $event)"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElOption
      v-for="status in statusList"
      :key="status.id"
      :label="status.name"
      :value="status.id"
    />
  </ElSelect>
</template>
