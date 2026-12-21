<script lang="ts" setup>
import type { IotDeviceGroupRespVO } from '@/api/iot/device/group'

import { getSimpleDeviceGroupList } from '@/api/iot/device/group'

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

/** 初始化 */
onMounted(async () => {
  groupList.value = await getSimpleDeviceGroupList()
})
</script>

<template>
  <el-select v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" class="w-1/1">
    <el-option v-for="group in groupList" :key="group.id" :label="group.name" :value="group.id" />
  </el-select>
</template>
