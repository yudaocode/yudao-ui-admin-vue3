<!-- BPM 流程分类选择器 -->
<script lang="ts" setup>
import type { BpmCategoryRespVO } from '@/api/bpm/category'

import { getSimpleCategoryList } from '@/api/bpm/category'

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

const list = ref<BpmCategoryRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleCategoryList()
})
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.code" :label="item.name" :value="item.code" />
  </ElSelect>
</template>
