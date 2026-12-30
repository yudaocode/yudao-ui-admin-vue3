<!-- TMS 可派车辆选择器 -->
<script lang="ts" setup>
import type { TmsDispatchVehicleRespVO } from '@/api/tms/dispatch/workbench'

import { getDispatchVehicleList } from '@/api/tms/dispatch/workbench'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'TmsDispatchVehicleSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    type: number // 车辆类别，参见 TmsVehicleCategoryEnum 枚举
    carrierId?: number // 承运商编号，自营为空
    outsourced?: boolean // 是否外协，未选承运商时不加载
    planDepartTime?: Date // 计划发车时间，证照按此日期检查
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  { disabled: false, clearable: true, placeholder: '请选择可派车辆' }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: TmsDispatchVehicleRespVO | undefined]
}>()

const loading = ref(false)
const list = ref<TmsDispatchVehicleRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value || undefined)
})

/** 加载可派车辆选项 */
async function loadList() {
  list.value = []
  // 外协未选承运商时，没有可选车辆
  if (props.outsourced && !props.carrierId) {
    return
  }
  loading.value = true
  try {
    list.value = await getDispatchVehicleList({
      type: props.type,
      carrierId: props.carrierId,
      planDepartTime: props.planDepartTime ? formatDateTime(props.planDepartTime) : undefined
    })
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

watch(() => [props.type, props.carrierId, props.outsourced, props.planDepartTime], loadList)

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
      :disabled="!item.dispatchable"
      :label="item.plateNo"
      :value="item.id"
    >
      <div class="flex items-center justify-between gap-12px">
        <span>{{ item.plateNo }}{{ item.loadWeight ? `（${item.loadWeight} 吨）` : '' }}</span>
        <span
          v-if="item.reasons.length"
          :class="
            item.dispatchable ? 'text-[var(--el-color-warning)]' : 'text-[var(--el-color-danger)]'
          "
          class="text-12px"
        >
          {{ item.reasons.join('；') }}
        </span>
      </div>
    </ElOption>
  </ElSelect>
</template>
