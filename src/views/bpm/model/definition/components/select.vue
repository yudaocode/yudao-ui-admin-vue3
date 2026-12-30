<!-- BPM 流程定义选择器 -->
<script lang="ts" setup>
import type { BpmProcessDefinitionRespVO } from '@/api/bpm/definition'

import { getSimpleProcessDefinitionList } from '@/api/bpm/definition'

defineOptions({ name: 'BpmProcessDefinitionSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: string // 流程定义标识
    placeholder?: string
  }>(),
  {
    placeholder: '请选择流程定义'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: string | undefined]
}>()

const list = ref<BpmProcessDefinitionRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: string) {
  const key = arguments.length > 0 ? value : props.modelValue
  return list.value.find((item) => item.key === key)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleProcessDefinitionList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.key" :label="item.name" :value="item.key" />
  </ElSelect>
</template>
