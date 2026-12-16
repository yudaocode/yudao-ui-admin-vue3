<!-- AI 工作流选择器 -->
<template>
  <el-select
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
  >
    <el-option v-for="item in list" :key="item.id" :label="item.name" :value="item.id">
      <span>{{ item.name }}</span>
      <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]"
        >v{{ item.version }}</span
      >
    </el-option>
  </el-select>
</template>
<script lang="ts" setup>
import * as WorkflowApi from '@/api/ai1/workflow'
import type { WorkflowVO } from '@/api/ai1/workflow'

/** AI 工作流选择器：当前用户可以正式运行的（启用、已发布，且本人的或已公开的） */
defineOptions({ name: 'AiWorkflowSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    placeholder?: string
  }>(),
  {
    placeholder: '请选择工作流'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const list = ref<Pick<WorkflowVO, 'id' | 'name' | 'version'>[]>([]) // 工作流列表
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = await WorkflowApi.getWorkflowSimpleList()
})
</script>
