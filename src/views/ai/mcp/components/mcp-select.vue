<!-- AI MCP 选择器：当前用户可用的（本人的，或已公开且启用的） -->
<script lang="ts" setup>
import type { AiMcpRespVO } from '@/api/ai/mcp'

import { getSimpleMcpList } from '@/api/ai/mcp'

defineOptions({ name: 'AiMcpSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    options?: Pick<AiMcpRespVO, 'id' | 'name'>[] // 父级已加载的MCP，传入后（含空数组）不再自查
    placeholder?: string
  }>(),
  {
    placeholder: '请选择 MCP'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const loadedList = ref<Pick<AiMcpRespVO, 'id' | 'name'>[]>([]) // 未传 options 时查询的MCP
const list = computed(() => props.options ?? loadedList.value)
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
  if (props.options) {
    return
  }
  loadedList.value = await getSimpleMcpList()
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
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id!" />
  </ElSelect>
</template>
