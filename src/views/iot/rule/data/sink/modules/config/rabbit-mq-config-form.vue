<script lang="ts" setup>
import type { IotDataSinkRabbitMQConfig } from '@/api/iot/rule/data/sink'

import { useVModel } from '@vueuse/core'

import { IotDataSinkTypeEnum } from '@/utils/constants'
import { isEmpty } from '@/utils'

defineOptions({ name: 'RabbitMQConfigForm' })

const props = defineProps<{
  modelValue: any
}>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
const config = useVModel(props, 'modelValue', emit) as Ref<IotDataSinkRabbitMQConfig>

/** 初始化 */
onMounted(() => {
  if (!isEmpty(config.value)) {
    return
  }
  config.value = {
    type: IotDataSinkTypeEnum.RABBITMQ + '', // 序列化成对应类型时使用
    host: '',
    port: 5672,
    virtualHost: '/',
    username: '',
    password: '',
    exchange: '',
    routingKey: '',
    queue: ''
  }
})
</script>

<template>
  <ElFormItem label="主机地址" prop="config.host">
    <ElInput v-model="config.host" placeholder="请输入主机地址，如：localhost" />
  </ElFormItem>
  <ElFormItem label="端口" prop="config.port">
    <ElInputNumber
      v-model="config.port"
      :max="65535"
      :min="1"
      controls-position="right"
      placeholder="请输入端口"
    />
  </ElFormItem>
  <ElFormItem label="虚拟主机" prop="config.virtualHost">
    <ElInput v-model="config.virtualHost" placeholder="请输入虚拟主机" />
  </ElFormItem>
  <ElFormItem label="用户名" prop="config.username">
    <ElInput v-model="config.username" placeholder="请输入用户名" />
  </ElFormItem>
  <ElFormItem label="密码" prop="config.password">
    <ElInput v-model="config.password" placeholder="请输入密码" show-password type="password" />
  </ElFormItem>
  <ElFormItem label="交换机" prop="config.exchange">
    <ElInput v-model="config.exchange" placeholder="请输入交换机" />
  </ElFormItem>
  <ElFormItem label="路由键" prop="config.routingKey">
    <ElInput v-model="config.routingKey" placeholder="请输入路由键" />
  </ElFormItem>
  <ElFormItem label="队列" prop="config.queue">
    <ElInput v-model="config.queue" placeholder="请输入队列" />
  </ElFormItem>
</template>
