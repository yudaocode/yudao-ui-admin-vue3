<script lang="ts" setup>
import type { PmsKnowledgeLibraryRespVO } from '@/api/pms/kb/library'

import { getKnowledgeLibraryPage } from '@/api/pms/kb/library'
import { getAllPageItems } from '@/utils'

defineOptions({ name: 'PmsKnowledgeLibrarySelect' })
const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    multiple?: boolean
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    placeholder?: string
  }>(),
  {
    multiple: false,
    disabled: false,
    clearable: true,
    filterable: true,
    placeholder: '请选择知识库'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  change: [value: number | number[] | undefined]
}>()

const loading = ref(false)
const libraryList = ref<PmsKnowledgeLibraryRespVO[]>([]) // 可访问的知识库列表

/** 处理选中值变化 */
function handleChange(value: number | number[] | undefined) {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 查询可访问的知识库列表 */
async function getKnowledgeLibraryList() {
  loading.value = true
  try {
    libraryList.value = await getAllPageItems<PmsKnowledgeLibraryRespVO>((pageNo, pageSize) =>
      getKnowledgeLibraryPage({ pageNo, pageSize })
    )
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => libraryList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(getKnowledgeLibraryList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :clearable="clearable"
    :disabled="disabled"
    :filterable="filterable"
    :loading="loading"
    :model-value="modelValue"
    :multiple="multiple"
    :placeholder="placeholder"
    collapse-tags
    collapse-tags-tooltip
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="library in libraryList"
      :key="library.id"
      :label="library.name"
      :value="library.id"
    />
  </ElSelect>
</template>
