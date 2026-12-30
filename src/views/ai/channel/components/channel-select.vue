<!-- AI 消息渠道选择器 -->
<script lang="ts" setup>
import type { AiChannelRespVO } from '@/api/ai/channel'

import { getSimpleChannelList } from '@/api/ai/channel'

defineOptions({ name: 'AiChannelSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    options?: Pick<AiChannelRespVO, 'id' | 'name'>[] // 父级已加载的渠道，传入后（含空数组）不再自查
    placeholder?: string
  }>(),
  {
    placeholder: '请选择消息渠道'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const loadedList = ref<AiChannelRespVO[]>([]) // 未传 options 时查询的渠道
const list = computed(() => props.options ?? loadedList.value)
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
  if (props.options) {
    return
  }
  loadedList.value = await getSimpleChannelList()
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
