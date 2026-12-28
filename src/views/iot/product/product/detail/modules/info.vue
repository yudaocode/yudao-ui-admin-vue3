<script setup lang="ts">
import type { IotProductRespVO } from '@/api/iot/product/product'

import { useClipboard } from '@vueuse/core'

import { DICT_TYPE, DeviceTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const { product } = defineProps<{ product: IotProductRespVO }>()

const message = useMessage()
const { copy } = useClipboard()

const secretVisible = ref(false)

/** 复制产品密钥 */
async function copySecret() {
  if (product.productSecret) {
    await copy(product.productSecret)
    message.success('复制成功')
  }
}
</script>

<template>
  <ContentWrap>
    <ElDescriptions :column="3" title="产品信息" border>
      <ElDescriptionsItem label="产品名称">{{ product.name }}</ElDescriptionsItem>
      <ElDescriptionsItem label="所属分类">{{ product.categoryName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="设备类型">
        <DictTag :type="DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE" :value="product.deviceType" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(product.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="协议类型">
        <DictTag :type="DICT_TYPE.IOT_PROTOCOL_TYPE" :value="product.protocolType" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="序列化类型">
        <DictTag :type="DICT_TYPE.IOT_SERIALIZE_TYPE" :value="product.serializeType" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="产品状态">
        <DictTag :type="DICT_TYPE.IOT_PRODUCT_STATUS" :value="product.status" />
      </ElDescriptionsItem>
      <ElDescriptionsItem
        label="联网方式"
        v-if="[DeviceTypeEnum.DEVICE, DeviceTypeEnum.GATEWAY].includes(product.deviceType)"
      >
        <DictTag :type="DICT_TYPE.IOT_NET_TYPE" :value="product.netType!" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="动态注册">
        <ElTag :type="product.registerEnabled ? 'success' : 'info'">
          {{ product.registerEnabled ? '已开启' : '已关闭' }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="产品密钥">
        <div class="flex items-center">
          <span>{{ secretVisible ? product.productSecret : '******' }}</span>
          <ElButton link type="primary" class="ml-2" @click="secretVisible = !secretVisible">
            <Icon :icon="secretVisible ? 'ep:hide' : 'ep:view'" />
          </ElButton>
          <ElButton
            v-if="secretVisible && product.productSecret"
            link
            type="primary"
            class="ml-1"
            @click="copySecret"
          >
            <Icon icon="ep:document-copy" />
          </ElButton>
        </div>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="产品描述">{{ product.description }}</ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
