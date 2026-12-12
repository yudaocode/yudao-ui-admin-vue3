<!-- 设备选择器组件 -->
<script setup lang="ts">
import { getDeviceListByProductId } from '@/api/iot/device/device'
import { DICT_TYPE } from '@/utils/constants'
import { DEVICE_SELECTOR_OPTIONS } from '@/views/iot/utils/constants'

defineOptions({ name: 'DeviceSelector' })

const props = defineProps<{
  modelValue?: number // 设备编号
  productId?: number // 产品编号
}>()
const emit = defineEmits<{
  'update:modelValue': [value?: number]
  change: [value?: number]
}>()

const deviceLoading = ref(false)
const deviceList = ref<any[]>([])

/** 处理设备选择变化 */
function handleChange(value?: number) {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 加载产品下的设备列表 */
async function getDeviceList() {
  if (!props.productId) {
    deviceList.value = []
    return
  }

  try {
    deviceLoading.value = true
    const data = await getDeviceListByProductId(props.productId)
    deviceList.value = [DEVICE_SELECTOR_OPTIONS.ALL_DEVICES, ...(data || [])]
  } catch (error) {
    console.error('获取设备列表失败:', error)
    deviceList.value = [DEVICE_SELECTOR_OPTIONS.ALL_DEVICES]
  } finally {
    deviceLoading.value = false
  }
}

/** 产品变化时重新加载设备列表，清空产品时同时清空已选设备 */
watch(
  () => props.productId,
  (newProductId) => {
    if (newProductId) {
      getDeviceList()
    } else {
      deviceList.value = []
      // 清空当前选择的设备
      if (props.modelValue) {
        emit('update:modelValue', undefined)
        emit('change', undefined)
      }
    }
  },
  { immediate: true }
)
</script>

<template>
  <el-select
    :model-value="modelValue"
    @update:model-value="handleChange"
    placeholder="请选择设备"
    filterable
    clearable
    class="w-full"
    :loading="deviceLoading"
    :disabled="!productId"
  >
    <el-option
      v-for="device in deviceList"
      :key="device.id"
      :label="device.deviceName"
      :value="device.id"
    >
      <div class="flex items-center justify-between w-full py-4px">
        <div class="flex-1">
          <div class="text-14px font-500 text-[var(--el-text-color-primary)] mb-2px">
            {{ device.deviceName }}
          </div>
          <div class="text-12px text-[var(--el-text-color-secondary)]">{{ device.deviceKey }}</div>
        </div>
        <div class="flex items-center gap-4px" v-if="device.id > 0">
          <DictTag :type="DICT_TYPE.IOT_DEVICE_STATE" :value="device.state" />
        </div>
      </div>
    </el-option>
  </el-select>
</template>
