<!-- 快递公司选择器 -->
<script lang="ts" setup>
import type { DeliveryExpressSimpleRespVO } from '@/api/mall/trade/delivery/express'

import { getSimpleDeliveryExpressList } from '@/api/mall/trade/delivery/express'

defineOptions({ name: 'DeliveryExpressSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
  }>(),
  {
    placeholder: '请选择快递公司'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<DeliveryExpressSimpleRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleDeliveryExpressList()
})
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id!" />
  </ElSelect>
</template>
