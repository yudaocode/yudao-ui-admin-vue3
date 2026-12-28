<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import HttpRequestParamSetting from './http-request-param-setting.vue'

const props = defineProps<{
  modelValue: Record<string, any>
  formFieldOptions: Record<string, any>
}>()
const emit = defineEmits<{
  'update:modelValue': [newValue: Record<string, any>]
}>()
const listenerFormRef = ref<FormInstance>()
const configForm = computed({
  get() {
    return props.modelValue
  },
  set(newValue) {
    emit('update:modelValue', newValue)
  }
})
const taskListener = ref([
  {
    name: '创建任务',
    type: 'Create'
  },
  {
    name: '指派任务执行人员',
    type: 'Assign'
  },
  {
    name: '完成任务',
    type: 'Complete'
  }
])

/** 校验监听器表单 */
async function validate() {
  return (await listenerFormRef.value?.validate(() => undefined)) ?? false
}

defineExpose({ validate })
</script>

<template>
  <ElForm ref="listenerFormRef" :model="configForm" label-position="top">
    <div v-for="(listener, listenerIdx) in taskListener" :key="listenerIdx">
      <ElDivider content-position="left">
        <ElText tag="b" size="large">{{ listener.name }}</ElText>
      </ElDivider>
      <ElFormItem>
        <ElSwitch
          v-model="configForm[`task${listener.type}ListenerEnable`]"
          active-text="开启"
          inactive-text="关闭"
        />
      </ElFormItem>
      <div v-if="configForm[`task${listener.type}ListenerEnable`]">
        <ElFormItem>
          <ElAlert
            title="仅支持 POST 请求，以请求体方式接收参数"
            type="warning"
            show-icon
            :closable="false"
          />
        </ElFormItem>
        <ElFormItem
          label="请求地址"
          :prop="`task${listener.type}ListenerPath`"
          :rules="{
            required: true,
            message: '请求地址不能为空',
            trigger: 'blur'
          }"
        >
          <ElInput v-model="configForm[`task${listener.type}ListenerPath`]" />
        </ElFormItem>
        <HttpRequestParamSetting
          :header="configForm[`task${listener.type}Listener`].header"
          :body="configForm[`task${listener.type}Listener`].body"
          :bind="`task${listener.type}Listener`"
        />
      </div>
    </div>
  </ElForm>
</template>
