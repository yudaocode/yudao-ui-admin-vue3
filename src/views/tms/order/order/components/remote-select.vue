<!-- TMS 运输订单选择器：按订单号远程搜索 -->
<script lang="ts" setup>
import type { TmsOrderRespVO } from '@/api/tms/order'

import { getOrder, getOrderPage } from '@/api/tms/order'

defineOptions({ name: 'TmsOrderRemoteSelect' })
const props = withDefaults(defineProps<{ disabled?: boolean; modelValue?: number }>(), {
  disabled: false
})
const emit = defineEmits<{
  change: [item: TmsOrderRespVO | undefined]
  'update:modelValue': [value: number | undefined]
}>()

const loading = ref(false)
const list = ref<TmsOrderRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value || undefined)
})

/** 搜索订单 */
async function handleSearch(orderNo: string) {
  loading.value = true
  try {
    const data = await getOrderPage({ pageNo: 1, pageSize: 20, orderNo })
    list.value = data.list
  } finally {
    loading.value = false
  }
}

/** 选中变化 */
function handleChange(value?: number) {
  emit(
    'change',
    list.value.find((item) => item.id === value)
  )
}

/** 回显不在候选中的订单 */
watch(
  () => props.modelValue,
  async (value) => {
    if (!value || list.value.some((item) => item.id === value)) {
      return
    }
    const order = await getOrder(value)
    if (order) {
      list.value.push(order)
    }
  },
  { immediate: true }
)

/** 初始化 */
onMounted(() => handleSearch(''))
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :disabled="disabled"
    :loading="loading"
    :remote-method="handleSearch"
    class="w-1/1"
    clearable
    filterable
    placeholder="请输入订单号搜索"
    remote
    @change="handleChange"
  >
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="`${item.no}（${item.customerName}）`"
      :value="item.id"
    />
  </ElSelect>
</template>
