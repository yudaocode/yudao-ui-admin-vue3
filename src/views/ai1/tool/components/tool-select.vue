<!-- AI 工具选择器：当前用户可用的（本人的，或已公开且启用的） -->
<script lang="ts" setup>
import type { AiToolRespVO } from '@/api/ai1/tool'

import { getSimpleToolList } from '@/api/ai1/tool'

defineOptions({ name: 'AiToolSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    placeholder?: string
  }>(),
  {
    placeholder: '请选择工具'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const list = ref<Pick<AiToolRespVO, 'id' | 'name' | 'code'>[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleToolList()
})
</script>

<template>
  <el-select
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
  >
    <el-option v-for="item in list" :key="item.id" :label="item.name" :value="item.id">
      <span>{{ item.name }}</span>
      <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">{{ item.code }}</span>
    </el-option>
  </el-select>
</template>
