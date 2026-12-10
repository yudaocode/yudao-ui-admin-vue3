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
function handleForm(type: string, id?: number) {
  formRef.value!.open(type, id)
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
        <el-col>
          <el-row>
            <span class="text-xl font-bold">{{ device.deviceName }}</span>
          </el-row>
        </el-col>
      </div>
      <div>
        <!-- 右上：按钮 -->
        <el-button
          @click="handleForm('update', device.id)"
          v-hasPermi="['iot:device:update']"
          v-if="product.status === 0"
        >
          编辑
        </el-button>
      </div>
    </div>
  </div>
  <ContentWrap class="mt-10px">
    <el-descriptions :column="5" direction="horizontal">
      <el-descriptions-item label="产品">
        <el-link @click="goToProductDetail(product.id)">{{ product.name }}</el-link>
      </el-descriptions-item>
      <el-descriptions-item label="ProductKey">
        {{ product.productKey }}
        <el-button @click="copyToClipboard(product.productKey)">复制</el-button>
      </el-descriptions-item>
    </el-descriptions>
  </ContentWrap>
  <!-- 表单弹窗 -->
  <DeviceForm ref="formRef" @success="emit('refresh')" />
</template>
