<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { IotAlertConfigRespVO } from '@/api/iot/alert/config'

import { useVModel } from '@vueuse/core'

import { getSimpleAlertConfigList } from '@/api/iot/alert/config'
import { buildAlertConfigRules } from '@/views/iot/utils/scene-rule'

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

const loading = ref(false)
const alertConfigs = ref<IotAlertConfigRespVO[]>([]) // 已启用的告警配置

/** 处理告警配置选择变化 */
function handleChange(value?: number) {
  emit('update:modelValue', value)
  nextTick(() => {
    innerFormRef.value?.validateField('alertConfigId').catch(() => {})
  })
}

/** 加载告警配置列表 */
async function loadAlertConfigs() {
  loading.value = true
  try {
    alertConfigs.value = await getSimpleAlertConfigList()
  } finally {
    loading.value = false
  }
}

/** 校验表单 */
async function validate(): Promise<boolean> {
  if (!innerFormRef.value) {
    return true
  }
  try {
    await innerFormRef.value.validate()
    return true
  } catch {
    return false
  }
}

/** 清除校验状态 */
function clearValidate() {
  innerFormRef.value?.clearValidate()
}

/** 初始化 */
onMounted(() => {
  loadAlertConfigs()
})

defineExpose({ validate, clearValidate })
</script>

<template>
  <el-form
    ref="innerFormRef"
    :model="formModel"
    :rules="formRules"
    label-width="110px"
    class="w-full"
  >
    <el-form-item label="告警配置" prop="alertConfigId" required>
      <el-select
        v-model="localValue"
        placeholder="请选择告警配置"
        filterable
        clearable
        @change="handleChange"
        class="w-full"
        :loading="loading"
      >
        <el-option
          v-for="config in alertConfigs"
          :key="config.id"
          :label="config.name"
          :value="config.id"
        />
      </el-select>
    </el-form-item>
  </el-form>
</template>
