<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import { useVModel } from '@vueuse/core'

import { AlertConfigSelect } from '@/views/iot/alert/config/components'
import { buildAlertConfigRules } from '@/views/iot/utils'

defineOptions({ name: 'AlertConfig' })

const props = defineProps<{
  modelValue?: number // 告警配置编号
}>()
const emit = defineEmits<{
  'update:modelValue': [value?: number]
}>()

const localValue = useVModel(props, 'modelValue', emit)
const innerFormRef = ref<FormInstance>()
const formRules = buildAlertConfigRules()
const formModel = computed(() => ({
  alertConfigId: localValue.value
}))

/** 处理告警配置选择变化 */
function handleChange(value?: number) {
  emit('update:modelValue', value)
  nextTick(() => {
    innerFormRef.value?.validateField('alertConfigId', () => undefined)
  })
}

/** 校验表单 */
async function validate(): Promise<boolean> {
  if (!innerFormRef.value) {
    return true
  }
  return innerFormRef.value.validate(() => undefined)
}

/** 清除校验状态 */
function clearValidate() {
  innerFormRef.value?.clearValidate()
}

defineExpose({ validate, clearValidate })
</script>

<template>
  <ElForm
    ref="innerFormRef"
    :model="formModel"
    :rules="formRules"
    label-width="110px"
    class="w-full"
  >
    <ElFormItem label="告警配置" prop="alertConfigId" required>
      <AlertConfigSelect v-model="localValue" clearable class="w-full" @change="handleChange" />
    </ElFormItem>
  </ElForm>
</template>
