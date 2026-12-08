<template>
  <DeviceDetailsHeader
    :loading="loading"
    :product="product"
    :device="device"
    @refresh="getDeviceData"
  />
  <el-col>
    <el-tabs v-model="activeTab">
      <el-tab-pane label="设备信息" name="info">
        <DeviceDetailsInfo v-if="activeTab === 'info'" :product="product" :device="device" />
      </el-tab-pane>
      <el-tab-pane label="物模型数据" name="model">
        <DeviceDetailsThingModel
          v-if="activeTab === 'model'"
          :device-id="device.id"
          :thing-model-list="thingModelList"
        />
      </el-tab-pane>
      <el-tab-pane
        label="子设备管理"
        name="subDevice"
        v-if="product.deviceType === DeviceTypeEnum.GATEWAY"
      >
        <DeviceDetailsSubDevice v-if="activeTab === 'subDevice'" :gateway-id="device.id" />
      </el-tab-pane>
      <el-tab-pane label="设备消息" name="log">
        <DeviceDetailsMessage v-if="activeTab === 'log'" :device-id="device.id" />
      </el-tab-pane>
      <el-tab-pane label="设备影子" name="shadow" v-if="checkPermi(['iot:device:shadow-query'])">
        <DeviceDetailsShadow
          v-if="activeTab === 'shadow'"
          :device-id="device.id"
          :thing-model-list="thingModelList"
        />
      </el-tab-pane>
      <el-tab-pane label="模拟设备" name="simulator">
        <DeviceDetailsSimulator
          v-if="activeTab === 'simulator'"
          :product="product"
          :device="device"
          :thing-model-list="thingModelList"
        />
      </el-tab-pane>
      <el-tab-pane label="设备配置" name="config">
        <DeviceDetailConfig
          v-if="activeTab === 'config'"
          :device="device"
          @success="getDeviceData"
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
          :device="device"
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
          :device="device"
          :thing-model-list="thingModelList"
        />
      </el-tab-pane>
    </el-tabs>
  </el-col>
</template>
<script lang="ts" setup>
import { parseId } from '@/utils/id'
import { checkPermi } from '@/utils/permission'

import { useTagsViewStore } from '@/store/modules/tagsView'
import type { IotProductRespVO } from '@/api/iot/product/product'
import type { IotThingModelRespVO } from '@/api/iot/thingmodel'
import type { IotDeviceRespVO } from '@/api/iot/device/device'
import { DeviceTypeEnum, ProtocolTypeEnum, getProduct } from '@/api/iot/product/product'
import { getThingModelList } from '@/api/iot/thingmodel'
import { getDevice } from '@/api/iot/device/device'
import DeviceDetailsHeader from './modules/header.vue'
import DeviceDetailsInfo from './modules/info.vue'
import DeviceDetailsThingModel from './modules/thing-model.vue'
import DeviceDetailsMessage from './modules/message.vue'
import DeviceDetailsShadow from './modules/shadow.vue'
import DeviceDetailsSimulator from './modules/simulator.vue'
import DeviceDetailConfig from './modules/config.vue'
import DeviceModbusConfig from './modules/modbus-config.vue'
import DeviceOpcUaConfig from './modules/opcua-config.vue'
import DeviceDetailsSubDevice from './modules/sub-device.vue'

defineOptions({ name: 'IoTDeviceDetail' })

const route = useRoute()
const message = useMessage()
const id = parseId(route.params.id) as number // 将字符串转换为数字
const loading = ref(true) // 加载中
const product = ref<IotProductRespVO>({} as IotProductRespVO) // 产品详情
const device = ref<IotDeviceRespVO>({} as IotDeviceRespVO) // 设备详情
const activeTab = ref('info') // 默认激活的标签页
const thingModelList = ref<IotThingModelRespVO[]>([]) // 物模型列表数据

/** 获取设备详情 */
const getDeviceData = async () => {
  loading.value = true
  try {
    device.value = await getDevice(id)
    await getProductData(device.value.productId)
    await loadThingModelList(device.value.productId)
  } finally {
    loading.value = false
  }
}

/** 获取产品详情 */
const getProductData = async (id: number) => {
  product.value = await getProduct(id)
}

/** 获取物模型列表 */
const loadThingModelList = async (productId: number) => {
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
const { delView } = useTagsViewStore() // 视图操作
const router = useRouter() // 路由
const { currentRoute } = router
onMounted(async () => {
  if (!id) {
    message.warning('参数错误，产品不能为空！')
    delView(unref(currentRoute))
    return
  }
  await getDeviceData()
  activeTab.value = (route.query.tab as string) || 'info'
})
</script>
