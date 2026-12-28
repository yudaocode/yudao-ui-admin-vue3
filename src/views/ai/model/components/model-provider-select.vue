<!-- AI 模型供应商选择器 -->
<script lang="ts" setup>
import type { AiModelProviderRespVO } from '@/api/ai/model/provider'

import { getSimpleModelProviderList } from '@/api/ai/model/provider'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'AiModelProviderSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
  }>(),
  {
    placeholder: '请选择模型供应商'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<AiModelProviderRespVO[]>([])
const options = computed(() => buildStatusOptions(list.value))
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return list.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleModelProviderList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" filterable>
    <ElOption
      v-for="item in options"
      :key="item.id"
      :label="item.name"
      :value="item.id!"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
