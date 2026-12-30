<!-- TMS 待派订单选择器：按订单号远程搜索 -->
<script lang="ts" setup>
import type { TmsDispatchOrderRespVO } from '@/api/tms/dispatch/workbench'

import { getDispatchOrderPage } from '@/api/tms/dispatch/workbench'

defineOptions({ name: 'TmsDispatchOrderSelect' })
const props = withDefaults(
  defineProps<{
    excludeIds?: number[] // 不可选的订单编号，例如说已在本车的订单
    placeholder?: string
  }>(),
  { excludeIds: () => [], placeholder: '输入订单号搜索待派订单' }
)
const emit = defineEmits<{ change: [item: TmsDispatchOrderRespVO | undefined] }>()

const selectValue = defineModel<number>()

const loading = ref(false)
const list = ref<TmsDispatchOrderRespVO[]>([])
const options = computed(() => list.value.filter((item) => !props.excludeIds.includes(item.id)))

/** 搜索待派订单 */
async function handleSearch(orderNo: string) {
  loading.value = true
  try {
    const data = await getDispatchOrderPage({ pageNo: 1, pageSize: 20, orderNo })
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

/** 格式化选中值 */
function format(value?: number) {
  return list.value.find((item) => item.id === value)?.no ?? ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :loading="loading"
    :placeholder="placeholder"
    :remote-method="handleSearch"
    class="w-1/1"
    filterable
    remote
    remote-show-suffix
    @change="handleChange"
    @focus="handleSearch('')"
  >
    <ElOption
      v-for="item in options"
      :key="item.id"
      :label="`${item.no}（${item.customerName}）`"
      :value="item.id"
    />
  </ElSelect>
</template>
