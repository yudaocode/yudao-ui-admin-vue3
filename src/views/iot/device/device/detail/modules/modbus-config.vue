<!-- Modbus 配置 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotDeviceModbusConfigRespVO } from '@/api/iot/device/modbus/config'
import type {
  IotDeviceModbusPointPageReqVO,
  IotDeviceModbusPointRespVO
} from '@/api/iot/device/modbus/point'
import type { IotProductRespVO } from '@/api/iot/product/product'
import type { IotThingModelRespVO } from '@/api/iot/thing-model'

import { getDeviceModbusConfig } from '@/api/iot/device/modbus/config'
import { deleteDeviceModbusPoint, getDeviceModbusPointPage } from '@/api/iot/device/modbus/point'
import { DICT_TYPE, ModbusFunctionCodeOptions, ProtocolTypeEnum } from '@/utils/constants'

import DeviceModbusConfigForm from './modbus-config-form.vue'
import DeviceModbusPointForm from './modbus-point-form.vue'

defineOptions({ name: 'DeviceModbusConfig' })

const props = defineProps<{
  device: IotDeviceRespVO
  product: IotProductRespVO
  thingModelList: IotThingModelRespVO[]
}>()

const message = useMessage()
const { t } = useI18n()

const isClient = computed(() => props.product.protocolType === ProtocolTypeEnum.MODBUS_TCP_CLIENT)
const isServer = computed(() => props.product.protocolType === ProtocolTypeEnum.MODBUS_TCP_SERVER)
const modbusConfig = ref<IotDeviceModbusConfigRespVO>()
const configFormRef = ref<InstanceType<typeof DeviceModbusConfigForm>>()

const pointLoading = ref(false)
const pointList = ref<IotDeviceModbusPointRespVO[]>([])
const total = ref(0)
const queryParams = reactive<IotDeviceModbusPointPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  deviceId: props.device.id,
  name: undefined,
  identifier: undefined
})
const pointFormRef = ref<InstanceType<typeof DeviceModbusPointForm>>()

/** 加载连接配置 */
async function getModbusConfig() {
  modbusConfig.value = await getDeviceModbusConfig(props.device.id)
}

/** 编辑连接配置 */
function handleEditConfig() {
  configFormRef.value?.open(modbusConfig.value)
}

/** 查询点位分页 */
async function getPointPage() {
  pointLoading.value = true
  try {
    const data = await getDeviceModbusPointPage(queryParams)
    pointList.value = data.list
    total.value = data.total
  } finally {
    pointLoading.value = false
  }
}

/** 搜索点位 */
function handleQuery() {
  queryParams.pageNo = 1
  getPointPage()
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.name = undefined
  queryParams.identifier = undefined
  handleQuery()
}

/** 新增或编辑点位 */
function handlePointForm(id?: number) {
  pointFormRef.value?.open(id)
}

/** 删除点位 */
async function handleDeletePoint(id: number, name: string) {
  try {
    await message.delConfirm('确定要删除点位【' + name + '】吗？')
  } catch {
    return
  }
  // 发起删除
  await deleteDeviceModbusPoint(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await getPointPage()
}

/** 格式化功能码 */
function formatFunctionCode(code: number) {
  const option = ModbusFunctionCodeOptions.find((item) => item.value === code)
  return option ? option.label : `${code}`
}

/** 格式化寄存器地址为十六进制；位点位追加位索引，例如 0x0010.8 */
function formatRegisterAddress(address: number, bitIndex?: number) {
  const hex = '0x' + address.toString(16).toUpperCase().padStart(4, '0')
  return bitIndex != null ? `${hex}.${bitIndex}` : hex
}

/** 初始化 */
onMounted(async () => {
  await getModbusConfig()
  await getPointPage()
})
</script>

<template>
  <div>
    <!-- 连接配置区域 -->
    <ContentWrap>
      <div class="flex items-center justify-between mb-4">
        <span class="text-lg font-medium">连接配置</span>
        <ElButton type="primary" @click="handleEditConfig" v-hasPermi="['iot:device:update']">
          编辑
        </ElButton>
      </div>

      <!-- 详情展示 -->
      <ElDescriptions :column="3" border direction="horizontal">
        <!-- Client 模式专有字段 -->
        <template v-if="isClient">
          <ElDescriptionsItem label="IP 地址">{{ modbusConfig?.ip }}</ElDescriptionsItem>
          <ElDescriptionsItem label="端口">{{ modbusConfig?.port }}</ElDescriptionsItem>
        </template>
        <!-- 公共字段 -->
        <ElDescriptionsItem label="从站地址">{{ modbusConfig?.slaveId }}</ElDescriptionsItem>
        <!-- Client 模式专有字段 -->
        <template v-if="isClient">
          <ElDescriptionsItem label="连接超时">
            {{ modbusConfig?.timeout ? `${modbusConfig?.timeout} ms` : '' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="重试间隔">
            {{ modbusConfig?.retryInterval ? `${modbusConfig?.retryInterval} ms` : '' }}
          </ElDescriptionsItem>
        </template>
        <!-- Server 模式专有字段 -->
        <template v-if="isServer">
          <ElDescriptionsItem label="工作模式">
            <DictTag :type="DICT_TYPE.IOT_MODBUS_MODE" :value="modbusConfig?.mode ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="帧格式">
            <DictTag
              :type="DICT_TYPE.IOT_MODBUS_FRAME_FORMAT"
              :value="modbusConfig?.frameFormat ?? ''"
            />
          </ElDescriptionsItem>
        </template>
        <!-- 公共字段 -->
        <ElDescriptionsItem label="状态">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="modbusConfig?.status ?? ''" />
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>

    <!-- 点位配置区域 -->
    <ContentWrap class="mt-4">
      <div class="flex items-center justify-between mb-4">
        <span class="text-lg font-medium">点位配置</span>
        <ElButton type="primary" @click="handlePointForm()" v-hasPermi="['iot:device:update']">
          <Icon icon="ep:plus" class="mr-1" />
          新增点位
        </ElButton>
      </div>

      <!-- 搜索 -->
      <ElForm :model="queryParams" :inline="true" class="-mb-15px">
        <ElFormItem label="属性名称" prop="name">
          <ElInput
            v-model="queryParams.name"
            placeholder="请输入属性名称"
            clearable
            class="!w-200px"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem label="标识符" prop="identifier">
          <ElInput
            v-model="queryParams.identifier"
            placeholder="请输入标识符"
            clearable
            class="!w-200px"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton @click="handleQuery">
            <Icon icon="ep:search" class="mr-5px" />
            搜索
          </ElButton>
          <ElButton @click="handleReset">
            <Icon icon="ep:refresh" class="mr-5px" />
            重置
          </ElButton>
        </ElFormItem>
      </ElForm>

      <!-- 点位列表 -->
      <ElTable v-loading="pointLoading" :data="pointList" :stripe="true" class="mt-4">
        <ElTableColumn label="属性名称" align="center" prop="name" min-width="100" />
        <ElTableColumn label="标识符" align="center" prop="identifier" min-width="100">
          <template #default="scope">
            <ElTag size="small" type="primary">{{ scope.row.identifier }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="功能码" align="center" prop="functionCode" min-width="140">
          <template #default="scope">
            {{ formatFunctionCode(scope.row.functionCode) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="寄存器地址" align="center" prop="registerAddress" min-width="100">
          <template #default="scope">
            {{ formatRegisterAddress(scope.row.registerAddress, scope.row.bitIndex) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="寄存器数量" align="center" prop="registerCount" min-width="90" />
        <ElTableColumn label="数据类型" align="center" prop="rawDataType" min-width="90">
          <template #default="scope">
            <ElTag size="small" type="info">{{ scope.row.rawDataType }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="字节序" align="center" prop="byteOrder" min-width="80" />
        <ElTableColumn label="缩放因子" align="center" prop="scale" min-width="80" />
        <ElTableColumn label="轮询间隔" align="center" prop="pollInterval" min-width="90">
          <template #default="scope"> {{ scope.row.pollInterval }} ms </template>
        </ElTableColumn>
        <ElTableColumn label="状态" align="center" prop="status" min-width="80">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" align="center" fixed="right" width="120">
          <template #default="scope">
            <ElButton
              link
              type="primary"
              @click="handlePointForm(scope.row.id)"
              v-hasPermi="['iot:device:update']"
            >
              编辑
            </ElButton>
            <ElButton
              link
              type="danger"
              @click="handleDeletePoint(scope.row.id, scope.row.name)"
              v-hasPermi="['iot:device:update']"
            >
              删除
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>

      <!-- 分页 -->
      <Pagination
        :total="total"
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        @pagination="getPointPage"
      />
    </ContentWrap>

    <!-- 连接配置弹窗 -->
    <DeviceModbusConfigForm
      ref="configFormRef"
      :device-id="device.id"
      :protocol-type="product.protocolType"
      @success="getModbusConfig"
    />

    <!-- 点位表单弹窗 -->
    <DeviceModbusPointForm
      ref="pointFormRef"
      :device-id="device.id"
      :thing-model-list="thingModelList"
      @success="getPointPage"
    />
  </div>
</template>
