<!-- 回款期数选择器 -->
<script lang="ts" setup>
import type { CrmReceivablePlanRespVO } from '@/api/crm/receivable/plan'

defineOptions({ name: 'CrmReceivablePlanSelect' })

const props = defineProps<{
  options: CrmReceivablePlanRespVO[] // 父级按客户、合同加载的回款计划
}>()

const modelValue = defineModel<number>() // 回款计划编号

/** 获取期数的显示文本 */
function getPlanLabel(plan: CrmReceivablePlanRespVO) {
  return `第 ${plan.period} 期`
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  const plan = props.options.find((item) => item.id === id)
  return plan ? getPlanLabel(plan) : ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="modelValue" placeholder="请选择回款期数">
    <!-- 已回款的期数不可选 -->
    <ElOption
      v-for="item in options"
      :key="item.id"
      :disabled="!!item.receivableId"
      :label="getPlanLabel(item)"
      :value="item.id!"
    />
  </ElSelect>
</template>
