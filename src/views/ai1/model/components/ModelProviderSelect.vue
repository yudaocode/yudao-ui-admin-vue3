<!-- AI 模型供应商选择器 -->
<template>
  <el-select v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" filterable>
    <el-option v-for="item in list" :key="item.id" :label="item.name" :value="item.id!" />
  </el-select>
</template>
<script lang="ts" setup>
import type { AiModelProviderRespVO } from '@/api/ai1/model/provider'
import { getSimpleModelProviderList } from '@/api/ai1/model/provider'

/** AI 模型供应商选择器 */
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

const list = ref<AiModelProviderRespVO[]>([]) // 模型供应商列表
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 加载模型供应商列表 */
onMounted(async () => {
  list.value = await getSimpleModelProviderList()
})
</script>
