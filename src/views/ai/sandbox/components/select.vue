<!-- AI 沙箱配置选择器 -->
<script lang="ts" setup>
import type { AiSandboxConfigRespVO } from '@/api/ai/sandbox'

import { getSimpleSandboxConfigList, getUsableSandboxConfigSimpleList } from '@/api/ai/sandbox'

defineOptions({ name: 'AiSandboxConfigSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
    admin?: boolean // 是否控制台使用：是，全部配置（含已停用）；否，当前用户可用的配置
  }>(),
  {
    placeholder: '请选择沙箱配置',
    admin: false
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<Pick<AiSandboxConfigRespVO, 'id' | 'name' | 'status'>[]>([])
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
  list.value = props.admin
    ? await getSimpleSandboxConfigList()
    : await getUsableSandboxConfigSimpleList()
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
