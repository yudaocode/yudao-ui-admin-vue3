<!-- AI 工作流选择器 -->
<script lang="ts" setup>
import type { AiWorkflowRespVO } from '@/api/ai/workflow'
import { getSimpleWorkflowList } from '@/api/ai/workflow'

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

const list = ref<AiWorkflowRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => list.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleWorkflowList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id">
      <span>{{ item.name }}</span>
      <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">
        v{{ item.version }}
      </span>
    </ElOption>
  </ElSelect>
</template>
