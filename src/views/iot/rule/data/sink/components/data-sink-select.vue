<script lang="ts" setup>
import type { IotDataSinkRespVO } from '@/api/iot/rule/data/sink'

import { getSimpleDataSinkList } from '@/api/iot/rule/data/sink'

defineOptions({ name: 'IotDataSinkSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[] // 多选时是编号数组
    placeholder?: string
  }>(),
  {
    placeholder: '请选择数据目的'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const sinkList = ref<IotDataSinkRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  sinkList.value = await getSimpleDataSinkList()
})
</script>

<template>
  <el-select v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" class="w-1/1">
    <el-option v-for="sink in sinkList" :key="sink.id" :label="sink.name" :value="sink.id" />
  </el-select>
</template>
