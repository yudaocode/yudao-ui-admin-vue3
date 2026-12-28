<!-- 设备信息（头部） -->
<script setup lang="ts">
import type { IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotProductRespVO } from '@/api/iot/product/product'

import { useClipboard } from '@vueuse/core'

import { DeviceForm } from '@/views/iot/device/device/components'

const { product, device } = defineProps<{ product: IotProductRespVO; device: IotDeviceRespVO }>()
const emit = defineEmits<{ refresh: [] }>()

const message = useMessage()
const { t } = useI18n()
const router = useRouter()

const formRef = ref<InstanceType<typeof DeviceForm>>()

/** 编辑设备 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 复制到剪贴板 */
async function copyToClipboard(text: string) {
  const { copy, copied, isSupported } = useClipboard({ legacy: true, source: text })
  if (!isSupported) {
    message.error(t('common.copyError'))
    return
  }
  await copy()
  if (unref(copied)) {
    message.success(t('common.copySuccess'))
  }
}

/** 查看产品详情 */
function goToProductDetail(productId: number) {
  router.push({ name: 'IoTProductDetail', params: { id: productId } })
}
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <ElCol>
          <ElRow>
            <span class="text-xl font-bold">{{ device.deviceName }}</span>
          </ElRow>
        </ElCol>
      </div>
      <div>
        <!-- 右上：按钮 -->
        <ElButton
          @click="handleForm(device.id)"
          v-hasPermi="['iot:device:update']"
          v-if="product.status === 0"
        >
          编辑
        </ElButton>
      </div>
    </div>
  </div>
  <ContentWrap class="mt-10px">
    <ElDescriptions :column="5" direction="horizontal">
      <ElDescriptionsItem label="产品">
        <ElLink @click="goToProductDetail(product.id)">{{ product.name }}</ElLink>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="ProductKey">
        {{ product.productKey }}
        <ElButton @click="copyToClipboard(product.productKey)">复制</ElButton>
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
  <!-- 表单弹窗 -->
  <DeviceForm ref="formRef" @success="emit('refresh')" />
</template>
