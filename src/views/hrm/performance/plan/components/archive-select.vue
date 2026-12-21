<!-- 绩效归档计划选择器 -->
<script lang="ts" setup>
import type { HrmPerformancePlanRespVO } from '@/api/hrm/performance/assessment'

import { getPerformanceArchivePlanSimpleList } from '@/api/hrm/performance/assessment'

defineOptions({ name: 'HrmPerformanceArchivePlanSelect', inheritAttrs: false })

withDefaults(
  defineProps<{
    placeholder?: string
  }>(),
  {
    placeholder: '请选择考核计划'
  }
)
const modelValue = defineModel<number>() // 绩效计划编号

const list = ref<HrmPerformancePlanRespVO[]>([])

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return list.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getPerformanceArchivePlanSimpleList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
