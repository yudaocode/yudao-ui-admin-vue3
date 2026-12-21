<script lang="ts" setup>
import type { IotDataSinkKafkaConfig } from '@/api/iot/rule/data/sink'

import { useVModel } from '@vueuse/core'

import { IotDataSinkTypeEnum } from '@/utils/constants'
import { isEmpty } from '@/utils'

defineOptions({ name: 'KafkaMQConfigForm' })

const props = defineProps<{
  modelValue: any
}>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
const config = useVModel(props, 'modelValue', emit) as Ref<IotDataSinkKafkaConfig>

/** 初始化 */
onMounted(() => {
  if (!isEmpty(config.value)) {
    return
  }
  config.value = {
    type: IotDataSinkTypeEnum.KAFKA + '', // 序列化成对应类型时使用
    bootstrapServers: '',
    username: '',
    password: '',
    ssl: false,
    topic: ''
  }
})
</script>

<template>
  <ElFormItem label="服务地址" prop="config.bootstrapServers">
    <ElInput v-model="config.bootstrapServers" placeholder="请输入服务地址，如：localhost:9092" />
  </ElFormItem>
  <ElFormItem label="用户名" prop="config.username">
    <ElInput v-model="config.username" placeholder="请输入用户名" />
  </ElFormItem>
  <ElFormItem label="密码" prop="config.password">
    <ElInput v-model="config.password" placeholder="请输入密码" show-password type="password" />
  </ElFormItem>
  <ElFormItem label="启用 SSL" prop="config.ssl">
    <ElSwitch v-model="config.ssl" />
  </ElFormItem>
  <ElFormItem label="主题" prop="config.topic">
    <ElInput v-model="config.topic" placeholder="请输入主题" />
  </ElFormItem>
</template>
