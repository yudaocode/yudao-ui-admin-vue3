<!-- 设备信息 -->
<script setup lang="ts">
import type { IotDeviceAuthInfoRespVO, IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotProductRespVO } from '@/api/iot/product/product'

import { computed, ref } from 'vue'

import { useClipboard } from '@vueuse/core'

import { getDeviceAuthInfo } from '@/api/iot/device/device'
import { MapDialog } from '@/components/map'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

const { product, device } = defineProps<{ product: IotProductRespVO; device: IotDeviceRespVO }>()
const emit = defineEmits<{ refresh: [] }>()

const message = useMessage()
const { t } = useI18n()

const authDialogVisible = ref(false)
const authPasswordVisible = ref(false)
const authInfo = ref<IotDeviceAuthInfoRespVO>({} as IotDeviceAuthInfoRespVO)
const mapDialogRef = ref<InstanceType<typeof MapDialog>>()

const hasLocation = computed(() => device.longitude != null && device.latitude != null)

/** 打开地图弹窗 */
function openMapDialog() {
  mapDialogRef.value?.open(device.longitude, device.latitude)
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

/** 查看设备认证信息 */
async function handleAuthInfoDialogOpen() {
  authInfo.value = await getDeviceAuthInfo(device.id)
  // 显示设备认证信息弹框
  authDialogVisible.value = true
}

/** 关闭设备认证信息弹窗 */
function handleAuthInfoDialogClose() {
  authDialogVisible.value = false
}
</script>

<template>
  <div>
    <ContentWrap>
      <ElDescriptions :column="3" border>
        <ElDescriptionsItem label="产品名称">{{ product.name }}</ElDescriptionsItem>
        <ElDescriptionsItem label="ProductKey">{{ product.productKey }}</ElDescriptionsItem>
        <ElDescriptionsItem label="设备类型">
          <DictTag :type="DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE" :value="product.deviceType" />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="DeviceName">{{ device.deviceName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="备注名称">{{ device.nickname }}</ElDescriptionsItem>
        <ElDescriptionsItem label="当前状态">
          <DictTag :type="DICT_TYPE.IOT_DEVICE_STATE" :value="device.state" />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="创建时间">
          {{ formatDateTime(device.createTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="激活时间">
          {{ formatDateTime(device.activeTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="最后上线时间">
          {{ formatDateTime(device.onlineTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="最后离线时间">
          {{ formatDateTime(device.offlineTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="设备位置">
          <template v-if="hasLocation">
            <span class="mr-2">{{ device.longitude }}, {{ device.latitude }}</span>
            <ElButton type="primary" link @click="openMapDialog">
              <Icon icon="ep:location" class="mr-1" />
              查看地图
            </ElButton>
          </template>
          <span v-else class="text-[var(--el-text-color-secondary)]">暂无位置信息</span>
        </ElDescriptionsItem>
        <ElDescriptionsItem label="认证信息" v-if="checkPermi(['iot:device:auth-info'])">
          <ElButton type="primary" @click="handleAuthInfoDialogOpen" plain size="small">
            查看
          </ElButton>
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>

    <!-- 认证信息弹框 -->
    <Dialog
      title="设备认证信息"
      v-model="authDialogVisible"
      width="640px"
      :before-close="handleAuthInfoDialogClose"
    >
      <ElForm :model="authInfo" label-width="120px">
        <ElFormItem label="clientId">
          <ElInput v-model="authInfo.clientId" readonly>
            <template #append>
              <ElButton @click="copyToClipboard(authInfo.clientId)" type="primary">
                <Icon icon="ph:copy" />
              </ElButton>
            </template>
          </ElInput>
        </ElFormItem>
        <ElFormItem label="username">
          <ElInput v-model="authInfo.username" readonly>
            <template #append>
              <ElButton @click="copyToClipboard(authInfo.username)" type="primary">
                <Icon icon="ph:copy" />
              </ElButton>
            </template>
          </ElInput>
        </ElFormItem>
        <ElFormItem label="password">
          <ElInput
            v-model="authInfo.password"
            readonly
            :type="authPasswordVisible ? 'text' : 'password'"
          >
            <template #append>
              <ElButton @click="authPasswordVisible = !authPasswordVisible" type="primary">
                <Icon :icon="authPasswordVisible ? 'ph:eye-slash' : 'ph:eye'" />
              </ElButton>
              <ElButton @click="copyToClipboard(authInfo.password)" type="primary">
                <Icon icon="ph:copy" />
              </ElButton>
            </template>
          </ElInput>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="handleAuthInfoDialogClose">关闭</ElButton>
      </template>
    </Dialog>

    <!-- 地图弹窗 -->
    <MapDialog ref="mapDialogRef" />
  </div>

  <!-- TODO 待开发：设备标签 -->
</template>
