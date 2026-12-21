<!-- AI SKILL 选择器：当前用户可用的（本人的，或已公开且启用的） -->
<script lang="ts" setup>
import type { AiSkillRespVO } from '@/api/ai/skill'

import { getSimpleSkillList } from '@/api/ai/skill'

defineOptions({ name: 'AiSkillSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    placeholder?: string
  }>(),
  {
    placeholder: '请选择 SKILL'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const list = ref<Pick<AiSkillRespVO, 'id' | 'name'>[]>([])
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
  list.value = await getSimpleSkillList()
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
