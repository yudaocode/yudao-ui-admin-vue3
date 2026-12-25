<!-- AI 工具选择器：当前用户可用的（本人的，或已公开且启用的） -->
<script lang="ts" setup>
import type { AiToolRespVO } from '@/api/ai/tool'

import { getSimpleToolList } from '@/api/ai/tool'

defineOptions({ name: 'AiToolSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    options?: (Pick<AiToolRespVO, 'id' | 'name' | 'code'> & { disabled?: boolean })[] // 父级已加载的工具，传入后（含空数组）不再自查
    placeholder?: string
  }>(),
  {
    placeholder: '请选择工具'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const loadedList = ref<Pick<AiToolRespVO, 'id' | 'name' | 'code'>[]>([]) // 未传 options 时查询的工具
const list = computed<NonNullable<typeof props.options>>(() => props.options ?? loadedList.value)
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
  if (props.options) {
    return
  }
  loadedList.value = await getSimpleToolList()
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
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    >
      <span>{{ item.name }}</span>
      <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">{{ item.code }}</span>
    </ElOption>
  </ElSelect>
</template>
