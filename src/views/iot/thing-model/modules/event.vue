<!-- 产品的物模型表单（event 项） -->
<script lang="ts" setup>
import type { ThingModelEvent } from '@/api/iot/thing-model'

import { useVModel } from '@vueuse/core'

import { isEmpty } from '@/utils'
import { IoTThingModelEventTypeEnum, IoTThingModelParamDirectionEnum } from '@/utils/constants'

import ThingModelInputOutputParam from './input-output-param.vue'

defineOptions({ name: 'ThingModelEvent' })

const props = defineProps<{ modelValue: any; isStructDataSpecs?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()

const thingModelEvent = useVModel(props, 'modelValue', emit) as Ref<ThingModelEvent>

watch(
  () => thingModelEvent.value.type,
  (val: string) =>
    isEmpty(val) && (thingModelEvent.value.type = IoTThingModelEventTypeEnum.INFO.value),
  { immediate: true }
)
</script>

<template>
  <ElFormItem
    :rules="[{ required: true, message: '请选择事件类型', trigger: 'change' }]"
    label="事件类型"
    prop="event.type"
  >
    <ElRadioGroup v-model="thingModelEvent.type">
      <ElRadio
        v-for="eventType in Object.values(IoTThingModelEventTypeEnum)"
        :key="eventType.value"
        :value="eventType.value"
      >
        {{ eventType.label }}
      </ElRadio>
    </ElRadioGroup>
  </ElFormItem>
  <ElFormItem label="输出参数">
    <ThingModelInputOutputParam
      v-model="thingModelEvent.outputParams"
      :direction="IoTThingModelParamDirectionEnum.OUTPUT"
    />
  </ElFormItem>
</template>

<style lang="scss" scoped>
:deep(.el-form-item) {
  .el-form-item {
    margin-bottom: 0;
  }
}
</style>
