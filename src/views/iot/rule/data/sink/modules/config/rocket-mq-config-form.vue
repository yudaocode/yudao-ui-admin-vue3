<script lang="ts" setup>
import type { IotDataSinkRocketMQConfig } from '@/api/iot/rule/data/sink'

import { useVModel } from '@vueuse/core'

import { IotDataSinkTypeEnum } from '@/utils/constants'
import { isEmpty } from '@/utils'

defineOptions({ name: 'RocketMQConfigForm' })

const props = defineProps<{
  modelValue: any
}>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
const config = useVModel(props, 'modelValue', emit) as Ref<IotDataSinkRocketMQConfig>

/** 初始化 */
onMounted(() => {
  if (!isEmpty(config.value)) {
    return
  }
  config.value = {
    type: IotDataSinkTypeEnum.ROCKETMQ + '', // 序列化成对应类型时使用
    nameServer: '',
    accessKey: '',
    secretKey: '',
    group: '',
    topic: '',
    tags: ''
  }
})
</script>

<template>
  <ElFormItem label="NameServer" prop="config.nameServer">
    <ElInput v-model="config.nameServer" placeholder="请输入 NameServer 地址，如：127.0.0.1:9876" />
  </ElFormItem>
  <ElFormItem label="AccessKey" prop="config.accessKey">
    <ElInput v-model="config.accessKey" placeholder="请输入 AccessKey" />
  </ElFormItem>
  <ElFormItem label="SecretKey" prop="config.secretKey">
    <ElInput
      v-model="config.secretKey"
      placeholder="请输入 SecretKey"
      show-password
      type="password"
    />
  </ElFormItem>
  <ElFormItem label="消费组" prop="config.group">
    <ElInput v-model="config.group" placeholder="请输入消费组" />
  </ElFormItem>
  <ElFormItem label="主题" prop="config.topic">
    <ElInput v-model="config.topic" placeholder="请输入主题" />
  </ElFormItem>
  <ElFormItem label="标签" prop="config.tags">
    <ElInput v-model="config.tags" placeholder="请输入标签" />
  </ElFormItem>
</template>
