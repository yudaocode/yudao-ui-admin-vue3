<!-- AI Agent 选择器 -->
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
import type { AiAgentRespVO } from '@/api/ai1/agent'
import { getAgentAdminSimpleList, getSimpleAgentList } from '@/api/ai1/agent'

/** AI Agent 选择器 */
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

const list = ref<Pick<AiAgentRespVO, 'id' | 'name' | 'avatar'>[]>([]) // Agent 列表
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = props.admin
    ? await getAgentAdminSimpleList(props.status)
    : await getSimpleAgentList()
})
</script>
