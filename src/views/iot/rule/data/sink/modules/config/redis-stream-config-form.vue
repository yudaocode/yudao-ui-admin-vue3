<script lang="ts" setup>
import type { IotDataSinkRedisConfig } from '@/api/iot/rule/data/sink'

import { useVModel } from '@vueuse/core'

import {
  IOT_REDIS_DATA_STRUCTURE_OPTIONS,
  IotDataSinkTypeEnum,
  IotRedisDataStructureEnum
} from '@/utils/constants'
import { isEmpty } from '@/utils'

defineOptions({ name: 'RedisStreamMQConfigForm' })

const props = defineProps<{
  modelValue: any
}>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
const config = useVModel(props, 'modelValue', emit) as Ref<IotDataSinkRedisConfig>

/** 初始化 */
onMounted(() => {
  if (!isEmpty(config.value)) {
    config.value.dataStructure ??= IotRedisDataStructureEnum.STREAM
    return
  }
  config.value = {
    type: IotDataSinkTypeEnum.REDIS_STREAM + '', // 序列化成对应类型时使用
    host: '',
    port: 6379,
    password: '',
    database: 0,
    dataStructure: IotRedisDataStructureEnum.STREAM,
    topic: ''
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
  <ElFormItem label="密码" prop="config.password">
    <ElInput v-model="config.password" placeholder="请输入密码" show-password type="password" />
  </ElFormItem>
  <ElFormItem label="数据库" prop="config.database">
    <ElInputNumber
      v-model="config.database"
      :max="15"
      :min="0"
      controls-position="right"
      placeholder="请输入数据库索引"
    />
  </ElFormItem>
  <ElFormItem label="主题" prop="config.topic">
    <ElInput v-model="config.topic" placeholder="请输入主题" />
  </ElFormItem>
  <ElFormItem label="数据结构" prop="config.dataStructure">
    <ElSelect v-model="config.dataStructure" placeholder="请选择数据结构" class="w-1/1">
      <ElOption
        v-for="item in IOT_REDIS_DATA_STRUCTURE_OPTIONS"
        :key="item.value"
        :label="item.label"
        :value="item.value"
      />
    </ElSelect>
  </ElFormItem>
  <ElFormItem
    v-if="config.dataStructure === IotRedisDataStructureEnum.HASH"
    label="Hash 字段"
    prop="config.hashField"
  >
    <ElInput v-model="config.hashField" placeholder="留空时使用设备 ID" />
  </ElFormItem>
  <ElFormItem
    v-if="config.dataStructure === IotRedisDataStructureEnum.ZSET"
    label="Score 字段"
    prop="config.scoreField"
  >
    <ElInput v-model="config.scoreField" placeholder="留空时使用当前时间戳" />
  </ElFormItem>
</template>
