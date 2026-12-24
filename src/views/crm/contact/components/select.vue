<!-- 联系人下拉选择器 -->
<script lang="ts" setup>
import type { CrmContactRespVO } from '@/api/crm/contact'

import { getSimpleContactList } from '@/api/crm/contact'

type ContactOption = CrmContactRespVO & { disabled?: boolean }

const props = defineProps<{
  customerId?: number // 所属客户编号，自查时只显示该客户的联系人
  options?: ContactOption[] // 父级已加载的选项，传入后不再查询和筛选
}>()

const modelValue = defineModel<number>()

const list = ref<CrmContactRespVO[]>([])
const contactOptions = computed<ContactOption[]>(() => {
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
  list.value = await getSimpleContactList()
})
</script>

<template>
  <ElSelect v-model="modelValue" placeholder="请选择联系人">
    <ElOption
      v-for="item in contactOptions"
      :key="item.id"
      :disabled="item.disabled"
      :label="item.name"
      :value="item.id"
    />
  </ElSelect>
</template>
