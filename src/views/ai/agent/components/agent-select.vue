<!-- AI Agent 选择器 -->
<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai/agent'

import { getAgentAdminSimpleList, getSimpleAgentList } from '@/api/ai/agent'

defineOptions({ name: 'AiAgentSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    placeholder?: string
    status?: number // 状态，为空时不过滤；仅控制台使用
    admin?: boolean // 是否控制台使用：是，同租户全部 Agent；否，当前用户可用的 Agent（本人的，或已公开且启用的）
  }>(),
  {
    placeholder: '请选择 Agent',
    admin: true
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const list = ref<AiAgentRespVO[]>([])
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
  list.value = props.admin
    ? await getAgentAdminSimpleList(props.status)
    : await getSimpleAgentList()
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
