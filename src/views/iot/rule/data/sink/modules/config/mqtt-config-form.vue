<script lang="ts" setup>
import type { IotDataSinkMqttConfig } from '@/api/iot/rule/data/sink'

import { useVModel } from '@vueuse/core'

import { IotDataSinkTypeEnum } from '@/utils/constants'
import { isEmpty } from '@/utils'

defineOptions({ name: 'MqttConfigForm' })

const props = defineProps<{
  modelValue: any
}>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
const config = useVModel(props, 'modelValue', emit) as Ref<IotDataSinkMqttConfig>

/** 初始化 */
onMounted(() => {
  if (!isEmpty(config.value)) {
    return
  }
  config.value = {
    type: IotDataSinkTypeEnum.MQTT + '', // 序列化成对应类型时使用
    url: '',
    username: '',
    password: '',
    clientId: '',
    topic: ''
  }
})
</script>

<template>
  <ElFormItem label="服务地址" prop="config.url">
    <ElInput v-model="config.url" placeholder="请输入MQTT服务地址，如：mqtt://localhost:1883" />
  </ElFormItem>
  <ElFormItem label="用户名" prop="config.username">
    <ElInput v-model="config.username" placeholder="请输入用户名" />
  </ElFormItem>
  <ElFormItem label="密码" prop="config.password">
    <ElInput v-model="config.password" placeholder="请输入密码" show-password type="password" />
  </ElFormItem>
  <ElFormItem label="客户端ID" prop="config.clientId">
    <ElInput v-model="config.clientId" placeholder="请输入客户端ID" />
  </ElFormItem>
  <ElFormItem label="主题" prop="config.topic">
    <ElInput v-model="config.topic" placeholder="请输入主题" />
  </ElFormItem>
</template>
