<script lang="ts" setup>
import type { PmsKnowledgeDocumentLabelRespVO } from '@/api/pms/kb/content/document/label'

import { getKnowledgeDocumentLabelList } from '@/api/pms/kb/content/document/label'

defineOptions({ name: 'PmsKnowledgeDocumentLabelSelect' })
const props = defineProps<{
  modelValue: number[]
}>()
const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const loading = ref(false)
const labelList = ref<PmsKnowledgeDocumentLabelRespVO[]>([])

/** 格式化选中值 */
function format(value?: number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (ids ?? [])
    .map((id) => labelList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  loading.value = true
  try {
    labelList.value = await getKnowledgeDocumentLabelList()
  } finally {
    loading.value = false
  }
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    class="w-full"
    clearable
    multiple
    :loading="loading"
    placeholder="请选择标签"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElOption v-for="label in labelList" :key="label.id" :label="label.name" :value="label.id" />
  </ElSelect>
</template>
