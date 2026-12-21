<!-- 设备详情页 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotProductRespVO } from '@/api/iot/product/product'
import type { IotThingModelRespVO } from '@/api/iot/thing-model'

import { getDevice } from '@/api/iot/device/device'
import { DeviceTypeEnum, ProtocolTypeEnum } from '@/utils/constants'
import { getProduct } from '@/api/iot/product/product'
import { getThingModelList } from '@/api/iot/thing-model'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'

import DeviceDetailConfig from './modules/config.vue'
import DeviceDetailsHeader from './modules/header.vue'
import DeviceDetailsInfo from './modules/info.vue'
import DeviceDetailsMessage from './modules/message.vue'
import DeviceModbusConfig from './modules/modbus-config.vue'
import DeviceOpcUaConfig from './modules/opcua-config.vue'
import DeviceDetailsShadow from './modules/shadow.vue'
import DeviceDetailsSimulator from './modules/simulator.vue'
import DeviceDetailsSubDevice from './modules/sub-device.vue'
import DeviceDetailsThingModel from './modules/thing-model.vue'

defineOptions({ name: 'IoTDeviceDetail' })

const route = useRoute()
const message = useMessage()
const { delView } = useTagsViewStore()
const router = useRouter()
const { currentRoute } = router

const id = parseId(route.params.id) as number
const loading = ref(true)
const product = ref<IotProductRespVO>({} as IotProductRespVO)
const detailData = ref<IotDeviceRespVO>({} as IotDeviceRespVO)
const activeTab = ref('info')
const thingModelList = ref<IotThingModelRespVO[]>([])

/** 加载设备详情 */
async function getDetail() {
  loading.value = true
  try {
    detailData.value = await getDevice(id)
    await getProductData(detailData.value.productId)
    await loadThingModelList(detailData.value.productId)
  } finally {
    loading.value = false
  }
}

/** 加载产品详情 */
async function getProductData(id: number) {
  const data = await getProduct(id)
  if (data) {
    product.value = data
  }
}

/** 加载物模型列表 */
async function loadThingModelList(productId: number) {
  try {
    const data = await getThingModelList({
      productId: productId
    })
    thingModelList.value = data || []
  } catch (error) {
    console.error('获取物模型列表失败:', error)
    thingModelList.value = []
  }
}

/** 初始化 */
onMounted(async () => {
  if (!id) {
    message.warning('参数错误，产品不能为空！')
    delView(unref(currentRoute))
    return
  }
  await getDetail()
  activeTab.value = (route.query.tab as string) || 'info'
})
</script>

<template>
  <DeviceDetailsHeader
    :loading="loading"
    :product="product"
    :device="detailData"
    @refresh="getDetail"
  />
  <el-col>
    <el-tabs v-model="activeTab">
      <el-tab-pane label="设备信息" name="info">
        <DeviceDetailsInfo v-if="activeTab === 'info'" :product="product" :device="detailData" />
      </el-tab-pane>
      <el-tab-pane label="物模型数据" name="model">
        <DeviceDetailsThingModel
          v-if="activeTab === 'model'"
          :device-id="detailData.id"
          :thing-model-list="thingModelList"
        />
      </el-tab-pane>
      <el-tab-pane
        label="子设备管理"
        name="subDevice"
        v-if="product.deviceType === DeviceTypeEnum.GATEWAY"
      >
        <DeviceDetailsSubDevice v-if="activeTab === 'subDevice'" :gateway-id="detailData.id" />
      </el-tab-pane>
      <el-tab-pane label="设备消息" name="log">
        <DeviceDetailsMessage v-if="activeTab === 'log'" :device-id="detailData.id" />
      </el-tab-pane>
      <el-tab-pane label="设备影子" name="shadow" v-if="checkPermi(['iot:device:shadow-query'])">
        <DeviceDetailsShadow
          v-if="activeTab === 'shadow'"
          :device-id="detailData.id"
          :thing-model-list="thingModelList"
        />
      </el-tab-pane>
      <el-tab-pane label="模拟设备" name="simulator">
        <DeviceDetailsSimulator
          v-if="activeTab === 'simulator'"
          :product="product"
          :device="detailData"
          :thing-model-list="thingModelList"
        />
      </el-tab-pane>
      <el-tab-pane label="设备配置" name="config">
        <DeviceDetailConfig
          v-if="activeTab === 'config'"
          :device="detailData"
          @success="getDetail"
        />
      </el-tab-pane>
      <el-tab-pane
        label="Modbus 配置"
        name="modbus"
        v-if="
          [ProtocolTypeEnum.MODBUS_TCP_CLIENT, ProtocolTypeEnum.MODBUS_TCP_SERVER].includes(
            product.protocolType as ProtocolTypeEnum
          )
        "
      >
        <DeviceModbusConfig
          v-if="activeTab === 'modbus'"
          :device="detailData"
          :product="product"
          :thing-model-list="thingModelList"
        />
      </el-tab-pane>
      <el-tab-pane
        label="OPC UA 配置"
        name="opcua"
        v-if="product.protocolType === ProtocolTypeEnum.OPC_UA_CLIENT"
      >
        <DeviceOpcUaConfig
          v-if="activeTab === 'opcua'"
          :device="detailData"
          :thing-model-list="thingModelList"
        />
      </el-tab-pane>
    </el-tabs>
  </el-col>
</template>
