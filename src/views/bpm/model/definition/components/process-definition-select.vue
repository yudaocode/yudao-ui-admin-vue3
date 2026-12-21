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

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleProcessDefinitionList()
})
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.key" :label="item.name" :value="item.key" />
  </ElSelect>
</template>
