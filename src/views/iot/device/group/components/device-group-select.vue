<script lang="ts" setup>
import type { IotDeviceGroupRespVO } from '@/api/iot/device/group'

import { getSimpleDeviceGroupList } from '@/api/iot/device/group'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'IotDeviceGroupSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[] // 多选时是编号数组
    placeholder?: string
  }>(),
  {
    placeholder: '请选择设备分组'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const groupList = ref<IotDeviceGroupRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => groupList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  groupList.value = await getSimpleDeviceGroupList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" class="w-1/1">
    <ElOption
      v-for="group in buildStatusOptions(groupList)"
      :key="group.id"
      :label="group.name"
      :value="group.id"
      :disabled="group.disabled"
    />
  </ElSelect>
</template>
