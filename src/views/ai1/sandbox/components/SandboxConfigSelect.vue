<!-- AI 沙箱配置选择器 -->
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
import type { AiSandboxConfigRespVO } from '@/api/ai1/sandbox'
import { getSimpleSandboxConfigList, getUsableSandboxConfigSimpleList } from '@/api/ai1/sandbox'

/** AI 沙箱配置选择器 */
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

const list = ref<Pick<AiSandboxConfigRespVO, 'id' | 'name' | 'status'>[]>([]) // 沙箱配置列表
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})
defineExpose({ list }) // 提供列表，用于展示配置名称

/** 初始化 */
onMounted(async () => {
  list.value = props.admin
    ? await getSimpleSandboxConfigList()
    : await getUsableSandboxConfigSimpleList()
})
</script>
