<!-- TMS 车辆选择器 -->
<script lang="ts" setup>
import type { TmsVehicleRespVO } from '@/api/tms/md/vehicle'

import { getSimpleVehicleList } from '@/api/tms/md/vehicle'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'TmsVehicleSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    vehicleCategory?: number // 车辆类别，参见 TmsVehicleCategoryEnum 枚举
    ownershipType?: number // 归属，参见 TmsOwnershipTypeEnum 枚举
    carrierId?: number // 承运商编号
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  { disabled: false, clearable: true, placeholder: '请选择车辆' }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: TmsVehicleRespVO | undefined]
}>()

const loading = ref(false)
const list = ref<(TmsVehicleRespVO & { disabled: boolean })[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value || undefined)
})

/** 加载车辆选项 */
async function loadList() {
  loading.value = true
  try {
    const options = await getSimpleVehicleList(
      props.vehicleCategory,
      props.ownershipType,
      props.carrierId
    )
    list.value = buildStatusOptions(options)
  } finally {
    loading.value = false
  }
}

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    list.value.find((item) => item.id === value)
  )
}

/** 格式化选中值 */
function format(value?: number) {
  return list.value.find((item) => item.id === value)?.plateNo ?? ''
}

watch(() => [props.vehicleCategory, props.ownershipType, props.carrierId], loadList)

/** 初始化 */
onMounted(loadList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :loading="loading"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="item in list"
      :key="item.id"
      :disabled="item.disabled"
      :label="item.disabled ? item.plateNo + '（已停用）' : item.plateNo"
      :value="item.id"
    >
      <div class="flex items-center justify-between gap-12px">
        <span>{{ item.plateNo }}{{ item.disabled ? '（已停用）' : '' }}</span>
        <span v-if="item.loadWeight" class="text-12px text-gray-400">
          核载 {{ item.loadWeight }} 吨
        </span>
      </div>
    </ElOption>
  </ElSelect>
</template>
