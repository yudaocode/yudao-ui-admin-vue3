<script lang="ts" setup>
import type { PmsIterationRespVO } from '@/api/pms/pm/iteration'

import { getIterationPage } from '@/api/pms/pm/iteration'
import { getAllPageItems } from '@/utils'

defineOptions({ name: 'PmsIterationSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    multiple?: boolean
    projectId: number
    placeholder?: string
  }>(),
  { multiple: false, placeholder: '请选择迭代' }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const loading = ref(false)
const iterationList = ref<PmsIterationRespVO[]>([])

/** 加载迭代选项 */
async function loadIterationList() {
  loading.value = true
  try {
    iterationList.value = await getAllPageItems<PmsIterationRespVO>((pageNo, pageSize) => {
      const params = { pageNo, pageSize, projectId: props.projectId }
      return getIterationPage(params)
    })
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => iterationList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

watch(() => props.projectId, loadIterationList, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    clearable
    :collapse-tags="multiple"
    collapse-tags-tooltip
    filterable
    :loading="loading"
    :multiple="multiple"
    :placeholder="placeholder"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElOption
      v-for="iteration in iterationList"
      :key="iteration.id"
      :label="iteration.name"
      :value="iteration.id!"
    />
  </ElSelect>
</template>
