<!-- IoT 设备选择器 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '@/api/iot/device/device'

import { getSimpleDeviceList } from '@/api/iot/device/device'

defineOptions({ name: 'IotDeviceSelect' })

const props = withDefaults(
  defineProps<{
    placeholder?: string
    productId?: number // 所属产品编号，为空时不能选择设备
  }>(),
  {
    placeholder: '请选择设备'
  }
)
const modelValue = defineModel<number>() // 设备编号

const loading = ref(false)
const list = ref<IotDeviceRespVO[]>([]) // 所属产品下的设备

/** 加载设备列表 */
async function getList() {
  const productId = props.productId
  list.value = []
  loading.value = !!productId
  if (!productId) {
    return
  }
  try {
    const data = await getSimpleDeviceList(undefined, productId)
    // 等待期间切换或清空了产品：丢弃响应，避免选到其它产品的设备
    if (productId === props.productId) {
      list.value = data
    }
  } finally {
    if (productId === props.productId) {
      loading.value = false
    }
  }
}

/** 获取已加载的设备 */
function getDevice(id?: number) {
  return list.value.find((item) => item.id === id)
}

/** 格式化选中值 */
function format(value?: number) {
  return getDevice(arguments.length > 0 ? value : modelValue.value)?.deviceName ?? ''
}

/** 监听所属产品变化，重新加载设备列表 */
watch(() => props.productId, getList, { immediate: true })

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, getDevice })
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :disabled="!productId"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
    clearable
    filterable
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.deviceName" :value="item.id" />
  </ElSelect>
</template>
