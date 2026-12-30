<!-- IoT 设备选择器 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '@/api/iot/device/device'

import { getSimpleDeviceList } from '@/api/iot/device/device'

defineOptions({ name: 'IotDeviceSelect' })

const props = withDefaults(
  defineProps<{
    disabled?: boolean
    options?: IotDeviceRespVO[] // 父级已加载的设备列表，传入后（含空数组）不再按产品查询
    placeholder?: string
    productId?: number // 所属产品编号，未传 options 时为空则不能选择设备
  }>(),
  {
    disabled: false,
    options: undefined,
    placeholder: '请选择设备'
  }
)
const modelValue = defineModel<number | number[]>() // 设备编号，多选时是数组

const loading = ref(false)
const loadedList = ref<IotDeviceRespVO[]>([]) // 所属产品下的设备
const list = computed(() => props.options ?? loadedList.value)

/** 加载设备列表 */
async function getList() {
  if (props.options !== undefined) {
    return
  }
  const productId = props.productId
  loadedList.value = []
  loading.value = !!productId
  if (!productId) {
    return
  }
  try {
    const data = await getSimpleDeviceList(undefined, productId)
    // 等待期间切换或清空了产品：丢弃响应，避免选到其它产品的设备
    if (productId === props.productId) {
      loadedList.value = data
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
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => getDevice(id)?.deviceName)
    .filter(Boolean)
    .join('、')
}

/** 监听所属产品变化，重新加载设备列表 */
watch(() => props.productId, getList, { immediate: true })

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, getDevice })
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :disabled="disabled || (!options && !productId)"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
    clearable
    filterable
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.deviceName" :value="item.id" />
  </ElSelect>
</template>
