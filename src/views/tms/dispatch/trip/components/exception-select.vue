<!-- TMS 异常上报可选派车单选择器：按派车单号远程搜索 -->
<script lang="ts" setup>
import type { TmsTripRespVO } from '@/api/tms/dispatch/trip'

import { getExceptionTripSimpleList } from '@/api/tms/dispatch/trip'

defineOptions({ name: 'TmsTripExceptionSelect' })
const props = withDefaults(
  defineProps<{
    placeholder?: string
    trip?: TmsTripRespVO // 父级已加载的派车单，用于回显
  }>(),
  { placeholder: '请输入派车单号搜索' }
)
const emit = defineEmits<{ change: [value: number | undefined] }>()

const selectValue = defineModel<number>()

const loading = ref(false)
const list = ref<TmsTripRespVO[]>([])
const options = computed(() => {
  const { trip } = props
  return !trip || list.value.some((item) => item.id === trip.id)
    ? list.value
    : [trip, ...list.value]
})

/** 搜索派车单 */
async function handleSearch(no: string) {
  loading.value = true
  try {
    list.value = await getExceptionTripSimpleList(no)
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  return options.value.find((item) => item.id === value)?.no ?? ''
}

/** 初始化 */
onMounted(() => handleSearch(''))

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
    clearable
    filterable
    remote
    @change="(value?: number) => emit('change', value || undefined)"
  >
    <ElOption
      v-for="item in options"
      :key="item.id"
      :label="`${item.no}（${item.vehicleNo} ${item.driverName}）`"
      :value="item.id"
    />
  </ElSelect>
</template>
