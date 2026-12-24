<!-- 合同下拉选择器 -->
<script lang="ts" setup>
import type { CrmContractRespVO } from '@/api/crm/contract'

defineProps<{
  options: (CrmContractRespVO & { disabled?: boolean })[] // 父级按客户加载的合同，禁选规则由父级标记
}>()

const modelValue = defineModel<number>()
</script>

<template>
  <ElSelect v-model="modelValue" placeholder="请选择合同">
    <ElOption
      v-for="item in options"
      :key="item.id"
      :disabled="item.disabled"
      :label="item.name"
      :value="item.id!"
    />
  </ElSelect>
</template>
