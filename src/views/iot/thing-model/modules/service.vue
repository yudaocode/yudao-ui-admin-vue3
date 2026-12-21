<!-- 产品的物模型表单（service 项） -->
<script lang="ts" setup>
import type { ThingModelService } from '@/api/iot/thing-model'

import { useVModel } from '@vueuse/core'

import { isEmpty } from '@/utils'
import {
  IoTThingModelParamDirectionEnum,
  IoTThingModelServiceCallTypeEnum
} from '@/utils/constants'

import ThingModelInputOutputParam from './input-output-param.vue'

defineOptions({ name: 'ThingModelService' })

const props = defineProps<{ modelValue: any; isStructDataSpecs?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()

const service = useVModel(props, 'modelValue', emit) as Ref<ThingModelService>

watch(
  () => service.value.callType,
  (val: string) =>
    isEmpty(val) && (service.value.callType = IoTThingModelServiceCallTypeEnum.ASYNC.value),
  { immediate: true }
)
</script>

<template>
  <ElFormItem
    :rules="[{ required: true, message: '请选择调用方式', trigger: 'change' }]"
    label="调用方式"
    prop="service.callType"
  >
    <ElRadioGroup v-model="service.callType">
      <ElRadio
        v-for="callType in Object.values(IoTThingModelServiceCallTypeEnum)"
        :key="callType.value"
        :value="callType.value"
      >
        {{ callType.label }}
      </ElRadio>
    </ElRadioGroup>
  </ElFormItem>
  <ElFormItem label="输入参数">
    <ThingModelInputOutputParam
      v-model="service.inputParams"
      :direction="IoTThingModelParamDirectionEnum.INPUT"
    />
  </ElFormItem>
  <ElFormItem label="输出参数">
    <ThingModelInputOutputParam
      v-model="service.outputParams"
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
