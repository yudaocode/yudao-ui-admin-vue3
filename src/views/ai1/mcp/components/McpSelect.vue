<!-- AI MCP 选择器 -->
<template>
  <el-select
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
  >
    <el-option v-for="item in list" :key="item.id" :label="item.name" :value="item.id!" />
  </el-select>
</template>
<script lang="ts" setup>
import type { AiMcpRespVO } from '@/api/ai1/mcp'
import { getSimpleMcpList } from '@/api/ai1/mcp'

/** AI MCP 选择器：当前用户可用的（本人的，或已公开且启用的） */
defineOptions({ name: 'AiMcpSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    placeholder?: string
  }>(),
  {
    placeholder: '请选择 MCP'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const list = ref<Pick<AiMcpRespVO, 'id' | 'name'>[]>([]) // MCP 列表
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleMcpList()
})
</script>
