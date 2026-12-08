<!-- AI SKILL 选择器 -->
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
import type { AiSkillRespVO } from '@/api/ai1/skill'
import { getSimpleSkillList } from '@/api/ai1/skill'

/** AI SKILL 选择器：当前用户可用的（本人的，或已公开且启用的） */
defineOptions({ name: 'AiSkillSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    placeholder?: string
  }>(),
  {
    placeholder: '请选择 SKILL'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const list = ref<Pick<AiSkillRespVO, 'id' | 'name'>[]>([]) // SKILL 列表
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleSkillList()
})
</script>
