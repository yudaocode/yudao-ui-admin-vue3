<!-- 工资条模板选择器 -->
<script lang="ts" setup>
import type { HrmSalarySlipTemplateRespVO } from '@/api/hrm/salary/slip/template'

defineOptions({ name: 'HrmSalarySlipTemplateSelect' })

const props = defineProps<{
  options: HrmSalarySlipTemplateRespVO[] // 父级已加载的工资条模板
}>()

const modelValue = defineModel<number>() // 工资条模板编号

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return props.options.find((item) => item.id === id)?.name ?? ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="modelValue" filterable placeholder="请选择工资条模板">
    <ElOption v-for="item in options" :key="item.id" :label="item.name" :value="item.id!" />
  </ElSelect>
</template>
