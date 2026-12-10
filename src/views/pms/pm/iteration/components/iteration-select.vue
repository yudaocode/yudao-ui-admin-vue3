<script lang="ts" setup>
import type { PmsIterationRespVO } from '@/api/pms/pm/iteration'

import { getIterationPage } from '@/api/pms/pm/iteration'
import { getAllPageItems } from '@/utils/page'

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

watch(() => props.projectId, loadIterationList, { immediate: true })
</script>

<template>
  <el-select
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
    <el-option
      v-for="iteration in iterationList"
      :key="iteration.id"
      :label="iteration.name"
      :value="iteration.id!"
    />
  </el-select>
</template>
