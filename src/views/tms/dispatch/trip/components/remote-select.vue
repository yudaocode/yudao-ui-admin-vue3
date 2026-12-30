<!-- TMS 派车单选择器：按派车单号远程搜索 -->
<script lang="ts" setup>
import type { TmsTripRespVO } from '@/api/tms/dispatch/trip'

import { getTripPage } from '@/api/tms/dispatch/trip'

defineOptions({ name: 'TmsTripRemoteSelect' })
const props = withDefaults(defineProps<{ disabled?: boolean; modelValue?: number }>(), {
  disabled: false
})
const emit = defineEmits<{
  change: [item: TmsTripRespVO | undefined]
  'update:modelValue': [value: number | undefined]
}>()

const loading = ref(false)
const list = ref<TmsTripRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value || undefined)
})

/** 搜索派车单 */
async function handleSearch(no: string) {
  loading.value = true
  try {
    const data = await getTripPage({ pageNo: 1, pageSize: 20, no })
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
    placeholder="请输入派车单号搜索"
    remote
    @change="handleChange"
  >
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="`${item.no}（${item.vehicleNo} ${item.driverName}）`"
      :value="item.id"
    />
  </ElSelect>
</template>
