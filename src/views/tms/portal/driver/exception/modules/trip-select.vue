<!-- 司机端可上报异常的派车单选择器 -->
<script lang="ts" setup>
import type { DriverPortalExceptionTripRespVO } from '@/api/tms/portal/driver/exception'

import { getDriverExceptionTripList } from '@/api/tms/portal/driver/exception'

defineOptions({ name: 'TmsDriverPortalTripSelect' })
withDefaults(
  defineProps<{
    placeholder?: string
  }>(),
  { placeholder: '请选择派车单' }
)
const emit = defineEmits<{ change: [item: DriverPortalExceptionTripRespVO | undefined] }>()

const selectValue = defineModel<number>()

const loading = ref(false)
const list = ref<DriverPortalExceptionTripRespVO[]>([])

/** 加载可上报的派车单 */
async function loadList() {
  loading.value = true
  try {
    list.value = await getDriverExceptionTripList()
  } finally {
    loading.value = false
  }
}

/** 选中变化 */
function handleChange(value?: number) {
  emit(
    'change',
    list.value.find((item) => item.tripId === value)
  )
}

/** 获取选项的显示文本 */
function format(value?: number) {
  return list.value.find((item) => item.tripId === value)?.tripNo ?? ''
}

/** 初始化 */
onMounted(loadList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :loading="loading"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
    no-data-text="没有运输中或 24 小时内完成的派车单"
    @change="handleChange"
  >
    <ElOption
      v-for="item in list"
      :key="item.tripId"
      :label="`${item.tripNo}（${item.vehiclePlate}）`"
      :value="item.tripId"
    />
  </ElSelect>
</template>
