<!-- 运费模板选择器 -->
<script lang="ts" setup>
import type { DeliveryExpressTemplateSimpleRespVO } from '@/api/mall/trade/delivery/express-template'

import { getSimpleDeliveryExpressTemplateList } from '@/api/mall/trade/delivery/express-template'

defineOptions({ name: 'DeliveryExpressTemplateSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
  }>(),
  {
    placeholder: '请选择运费模板'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<DeliveryExpressTemplateSimpleRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleDeliveryExpressTemplateList()
})
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id!" />
  </ElSelect>
</template>
