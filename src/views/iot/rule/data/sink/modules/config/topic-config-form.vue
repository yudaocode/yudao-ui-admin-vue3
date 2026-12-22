<script lang="ts" setup>
import type { IotDataSinkTopicConfig } from '@/api/iot/rule/data/sink'

import { useClipboard, useVModel } from '@vueuse/core'

import { IotDataSinkTypeEnum } from '@/utils/constants'
import { isEmpty } from '@/utils'
import { ProductSelect } from '@/views/iot/product/product/components'

defineOptions({ name: 'TopicConfigForm' })

const props = defineProps<{
  modelValue: any
}>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
const config = useVModel(props, 'modelValue', emit) as Ref<IotDataSinkTopicConfig>
const message = useMessage()

const { copy } = useClipboard({ legacy: true })

const topicPrefix = computed(() => `/broadcast/${config.value.productId || '{productId}'}/`) // Topic 前缀：由所属产品决定，不能修改

/** 复制完整 Topic */
async function handleCopy() {
  await copy(topicPrefix.value + config.value.topicSuffix)
  message.success('复制成功')
}

/** 初始化 */
onMounted(() => {
  if (isEmpty(config.value)) {
    config.value = {
      type: IotDataSinkTypeEnum.TOPIC + '', // 序列化成对应类型时使用
      productId: undefined,
      topicSuffix: ''
    }
  }
})
</script>

<template>
  <ElFormItem label="所属产品" prop="config.productId">
    <ProductSelect v-model="config.productId" placeholder="请选择 Topic 所属产品" />
  </ElFormItem>
  <ElFormItem label="Topic" prop="config.topicSuffix">
    <ElInput v-model="config.topicSuffix" placeholder="请输入后缀，如：env/temperature">
      <template #prepend>{{ topicPrefix }}</template>
      <template #suffix>
        <ElTooltip placement="top" :trigger="['hover', 'focus']">
          <template #content>
            <div class="max-w-320px leading-20px">
              同租户的 MQTT、EMQX 设备订阅后就能收到。平台不补发离线期间的消息。
            </div>
          </template>
          <span tabindex="0" aria-label="Topic 说明" class="inline-flex cursor-help">
            <Icon icon="ep:question-filled" />
          </span>
        </ElTooltip>
      </template>
      <template #append>
        <ElButton :disabled="!config.productId || !config.topicSuffix" @click="handleCopy">
          复制
        </ElButton>
      </template>
    </ElInput>
  </ElFormItem>
</template>
