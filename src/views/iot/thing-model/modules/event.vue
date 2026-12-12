<!-- 产品的物模型表单（event 项） -->
<script lang="ts" setup>
import type { ThingModelEvent } from '@/api/iot/thing-model'

import { useVModel } from '@vueuse/core'

import { isEmpty } from '@/utils/is'
import { IoTThingModelEventTypeEnum } from '@/utils/constants'
import { IoTThingModelParamDirectionEnum } from '@/views/iot/utils/constants'

import ThingModelInputOutputParam from './input-output-param.vue'

defineOptions({ name: 'ThingModelEvent' })

const props = defineProps<{ modelValue: any; isStructDataSpecs?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()

const thingModelEvent = useVModel(props, 'modelValue', emit) as Ref<ThingModelEvent>

/** 默认选中 INFO 信息 */
watch(
  () => thingModelEvent.value.type,
  (val: string) =>
    isEmpty(val) && (thingModelEvent.value.type = IoTThingModelEventTypeEnum.INFO.value),
  { immediate: true }
)
</script>

<template>
  <el-form-item
    :rules="[{ required: true, message: '请选择事件类型', trigger: 'change' }]"
    label="事件类型"
    prop="event.type"
  >
    <el-radio-group v-model="thingModelEvent.type">
      <el-radio
        v-for="eventType in Object.values(IoTThingModelEventTypeEnum)"
        :key="eventType.value"
        :value="eventType.value"
      >
        {{ eventType.label }}
      </el-radio>
    </el-radio-group>
  </el-form-item>
  <el-form-item label="输出参数">
    <ThingModelInputOutputParam
      v-model="thingModelEvent.outputParams"
      :direction="IoTThingModelParamDirectionEnum.OUTPUT"
    />
  </el-form-item>
</template>

<style lang="scss" scoped>
:deep(.el-form-item) {
  .el-form-item {
    margin-bottom: 0;
  }
}
</style>
