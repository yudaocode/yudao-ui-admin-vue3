<script lang="ts" setup>
import type { PmsWorkItemLabelRespVO } from '@/api/pms/pm/workitem/label'

import { getWorkItemLabelList } from '@/api/pms/pm/workitem/label'

defineOptions({ name: 'PmsWorkItemLabelSelect' })

withDefaults(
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

/** 初始化 */
onMounted(loadLabelList)

/** 暴露 getWorkItemLabelList，供标签管理后刷新选项 */
defineExpose({ getWorkItemLabelList: loadLabelList })
</script>

<template>
  <el-select
    :model-value="modelValue"
    clearable
    collapse-tags
    filterable
    :loading="loading"
    multiple
    :placeholder="placeholder"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-option v-for="label in labelList" :key="label.id" :label="label.name" :value="label.id!" />
  </el-select>
</template>
