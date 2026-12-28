<script lang="ts" setup>
import type { IotDataSinkWebSocketConfig } from '@/api/iot/rule/data/sink'

import { useVModel } from '@vueuse/core'

import { IotDataSinkTypeEnum } from '@/utils/constants'
import { isEmpty } from '@/utils'

defineOptions({ name: 'WebSocketConfigForm' })

const props = defineProps<{
  modelValue: any
}>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
const config = useVModel(props, 'modelValue', emit) as Ref<IotDataSinkWebSocketConfig>

/** 初始化 */
onMounted(() => {
  if (!isEmpty(config.value)) {
    return
  }
  config.value = {
    type: IotDataSinkTypeEnum.WEBSOCKET + '',
    serverUrl: '',
    connectTimeoutMs: 5000,
    sendTimeoutMs: 10000,
    heartbeatIntervalMs: 30000,
    heartbeatMessage: '{"type":"heartbeat"}',
    subprotocols: '',
    customHeaders: '',
    verifySslCert: true,
    dataFormat: 'JSON',
    reconnectIntervalMs: 5000,
    maxReconnectAttempts: 3,
    enableCompression: false,
    sendRetryCount: 1,
    sendRetryIntervalMs: 1000
  }
})
</script>

<template>
  <ElFormItem label="服务器地址" prop="config.serverUrl">
    <ElInput
      v-model="config.serverUrl"
      placeholder="请输入 WebSocket 地址，如：ws://localhost:8080/ws"
    />
  </ElFormItem>
  <ElFormItem label="连接超时(ms)" prop="config.connectTimeoutMs">
    <ElInputNumber
      v-model="config.connectTimeoutMs"
      :min="1000"
      :step="1000"
      controls-position="right"
    />
  </ElFormItem>
  <ElFormItem label="发送超时(ms)" prop="config.sendTimeoutMs">
    <ElInputNumber
      v-model="config.sendTimeoutMs"
      :min="1000"
      :step="1000"
      controls-position="right"
    />
  </ElFormItem>
  <ElFormItem label="心跳间隔(ms)" prop="config.heartbeatIntervalMs">
    <ElInputNumber
      v-model="config.heartbeatIntervalMs"
      :min="0"
      :step="1000"
      controls-position="right"
      placeholder="0 表示不启用心跳"
    />
  </ElFormItem>
  <ElFormItem label="心跳消息" prop="config.heartbeatMessage">
    <ElInput v-model="config.heartbeatMessage" placeholder="请输入心跳消息内容（JSON 格式）" />
  </ElFormItem>
  <ElFormItem label="子协议" prop="config.subprotocols">
    <ElInput v-model="config.subprotocols" placeholder="请输入子协议列表，多个用逗号分隔" />
  </ElFormItem>
  <ElFormItem label="自定义请求头" prop="config.customHeaders">
    <ElInput
      v-model="config.customHeaders"
      type="textarea"
      placeholder="请输入自定义请求头（JSON 格式）"
    />
  </ElFormItem>
  <ElFormItem label="验证 SSL 证书" prop="config.verifySslCert">
    <ElSwitch v-model="config.verifySslCert" />
  </ElFormItem>
  <ElFormItem label="数据格式" prop="config.dataFormat">
    <ElSelect v-model="config.dataFormat" placeholder="请选择数据格式">
      <ElOption label="JSON" value="JSON" />
      <ElOption label="TEXT" value="TEXT" />
    </ElSelect>
  </ElFormItem>
  <ElFormItem label="重连间隔(ms)" prop="config.reconnectIntervalMs">
    <ElInputNumber
      v-model="config.reconnectIntervalMs"
      :min="1000"
      :step="1000"
      controls-position="right"
    />
  </ElFormItem>
  <ElFormItem label="最大重连次数" prop="config.maxReconnectAttempts">
    <ElInputNumber v-model="config.maxReconnectAttempts" :min="0" controls-position="right" />
  </ElFormItem>
  <ElFormItem label="启用压缩" prop="config.enableCompression">
    <ElSwitch v-model="config.enableCompression" />
  </ElFormItem>
  <ElFormItem label="发送重试次数" prop="config.sendRetryCount">
    <ElInputNumber v-model="config.sendRetryCount" :min="0" controls-position="right" />
  </ElFormItem>
  <ElFormItem label="重试间隔(ms)" prop="config.sendRetryIntervalMs">
    <ElInputNumber
      v-model="config.sendRetryIntervalMs"
      :min="100"
      :step="500"
      controls-position="right"
    />
  </ElFormItem>
</template>
