<script lang="ts" setup>
import type { IotDataSinkRespVO } from '@/api/iot/rule/data/sink'

import { getSimpleDataSinkList } from '@/api/iot/rule/data/sink'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'IotDataSinkSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[] // 多选时是编号数组
    placeholder?: string
  }>(),
  {
    placeholder: '请选择数据目的'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const sinkList = ref<IotDataSinkRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => sinkList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  sinkList.value = await getSimpleDataSinkList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" class="w-1/1">
    <ElOption
      v-for="sink in buildStatusOptions(sinkList)"
      :key="sink.id"
      :label="sink.name"
      :value="sink.id"
      :disabled="sink.disabled"
    />
  </ElSelect>
</template>
