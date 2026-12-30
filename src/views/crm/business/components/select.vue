<!-- 商机下拉选择器 -->
<script lang="ts" setup>
import type { CrmBusinessRespVO } from '@/api/crm/business'

import { getSimpleBusinessList } from '@/api/crm/business'

const props = defineProps<{
  customerId?: number // 所属客户编号，自查时只显示该客户的商机
  options?: CrmBusinessRespVO[] // 父级已加载的选项，传入后不再查询和筛选
}>()

const modelValue = defineModel<number>()

const list = ref<CrmBusinessRespVO[]>([])
const businessOptions = computed(() => {
  if (props.options) {
    return props.options
  }
  if (props.customerId === undefined) {
    return list.value
  }
  return list.value.filter((item) => item.customerId === props.customerId)
})

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  list.value = await getSimpleBusinessList()
})
</script>

<template>
  <ElSelect v-model="modelValue" placeholder="请选择商机">
    <ElOption v-for="item in businessOptions" :key="item.id" :label="item.name" :value="item.id!" />
  </ElSelect>
</template>
