<!-- BPM 流程分类选择器 -->
<script lang="ts" setup>
import type { BpmCategoryRespVO } from '@/api/bpm/category'

import { getSimpleCategoryList } from '@/api/bpm/category'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'BpmCategorySelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: string // 流程分类标志
    placeholder?: string
  }>(),
  {
    placeholder: '请选择流程分类'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: string | undefined]
}>()

const list = ref<(BpmCategoryRespVO & { disabled: boolean })[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: string) {
  const code = arguments.length > 0 ? value : props.modelValue
  return list.value.find((item) => item.code === code)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = buildStatusOptions(await getSimpleCategoryList())
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder">
    <ElOption
      v-for="item in list"
      :key="item.code"
      :label="item.name"
      :value="item.code"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
