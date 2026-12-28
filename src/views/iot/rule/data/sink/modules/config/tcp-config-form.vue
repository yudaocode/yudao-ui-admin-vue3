<script lang="ts" setup>
import type { IotDataSinkTcpConfig } from '@/api/iot/rule/data/sink'

import { useVModel } from '@vueuse/core'

import { IotDataSinkTypeEnum } from '@/utils/constants'
import { isEmpty } from '@/utils'

defineOptions({ name: 'TcpConfigForm' })

const props = defineProps<{
  modelValue: any
}>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
const config = useVModel(props, 'modelValue', emit) as Ref<IotDataSinkTcpConfig>

/** 初始化 */
onMounted(() => {
  if (!isEmpty(config.value)) {
    return
  }
  config.value = {
    type: IotDataSinkTypeEnum.TCP + '',
    host: '',
    port: 8080,
    connectTimeoutMs: 5000,
    readTimeoutMs: 10000,
    ssl: false,
    sslCertPath: '',
    dataFormat: 'JSON',
    heartbeatIntervalMs: 30000,
    reconnectIntervalMs: 5000,
    maxReconnectAttempts: 3
  }
})
</script>

<template>
  <ElFormItem label="服务器地址" prop="config.host">
    <ElInput v-model="config.host" placeholder="请输入 TCP 服务器地址，如：localhost" />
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
  <ElFormItem label="连接超时(ms)" prop="config.connectTimeoutMs">
    <ElInputNumber
      v-model="config.connectTimeoutMs"
      :min="1000"
      :step="1000"
      controls-position="right"
      placeholder="请输入连接超时时间"
    />
  </ElFormItem>
  <ElFormItem label="读取超时(ms)" prop="config.readTimeoutMs">
    <ElInputNumber
      v-model="config.readTimeoutMs"
      :min="1000"
      :step="1000"
      controls-position="right"
      placeholder="请输入读取超时时间"
    />
  </ElFormItem>
  <ElFormItem label="启用 SSL" prop="config.ssl">
    <ElSwitch v-model="config.ssl" />
  </ElFormItem>
  <ElFormItem v-if="config.ssl" label="SSL 证书路径" prop="config.sslCertPath">
    <ElInput v-model="config.sslCertPath" placeholder="请输入 SSL 证书路径" />
  </ElFormItem>
  <ElFormItem label="数据格式" prop="config.dataFormat">
    <ElSelect v-model="config.dataFormat" placeholder="请选择数据格式">
      <ElOption label="JSON" value="JSON" />
      <ElOption label="BINARY" value="BINARY" />
    </ElSelect>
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
  <ElFormItem label="重连间隔(ms)" prop="config.reconnectIntervalMs">
    <ElInputNumber
      v-model="config.reconnectIntervalMs"
      :min="1000"
      :step="1000"
      controls-position="right"
      placeholder="请输入重连间隔时间"
    />
  </ElFormItem>
  <ElFormItem label="最大重连次数" prop="config.maxReconnectAttempts">
    <ElInputNumber
      v-model="config.maxReconnectAttempts"
      :min="0"
      controls-position="right"
      placeholder="请输入最大重连次数"
    />
  </ElFormItem>
</template>
