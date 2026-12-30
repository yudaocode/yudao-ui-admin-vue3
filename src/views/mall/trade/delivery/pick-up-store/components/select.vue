<!-- 自提门店选择组件 -->
<script lang="ts" setup>
import type { DeliveryPickUpStoreSimpleRespVO } from '@/api/mall/trade/delivery/pick-up-store'

import { getSimpleDeliveryPickUpStoreList } from '@/api/mall/trade/delivery/pick-up-store'

defineOptions({ name: 'PickUpStoreSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options?: DeliveryPickUpStoreSimpleRespVO[] // 父级已加载的门店列表，传入后（含空数组）不再查询
    placeholder?: string
  }>(),
  {
    placeholder: '请选择自提门店'
  }
)
const modelValue = defineModel<number | number[]>()

const list = ref<DeliveryPickUpStoreSimpleRespVO[]>([])
const storeOptions = computed(() => props.options ?? list.value)

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => storeOptions.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  if (props.options !== undefined) {
    return
  }
  list.value = await getSimpleDeliveryPickUpStoreList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder" class="w-1/1">
    <ElOption v-for="item in storeOptions" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
