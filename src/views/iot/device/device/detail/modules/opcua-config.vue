<!-- OPC UA 配置 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotDeviceOpcUaConfigRespVO } from '@/api/iot/device/opcua/config'
import type {
  IotDeviceOpcUaPointPageReqVO,
  IotDeviceOpcUaPointRespVO
} from '@/api/iot/device/opcua/point'
import type { IotThingModelRespVO } from '@/api/iot/thing-model'

import { getDeviceOpcUaConfig } from '@/api/iot/device/opcua/config'
import { deleteDeviceOpcUaPoint, getDeviceOpcUaPointPage } from '@/api/iot/device/opcua/point'
import {
  DICT_TYPE,
  OpcUaAuthTypeEnum,
  OpcUaAuthTypeOptions,
  OpcUaCollectModeOptions,
  OpcUaSecurityModeEnum
} from '@/utils/constants'

import DeviceOpcUaConfigForm from './opcua-config-form.vue'
import DeviceOpcUaPointForm from './opcua-point-form.vue'

defineOptions({ name: 'DeviceOpcUaConfig' })

const props = defineProps<{
  device: IotDeviceRespVO
  thingModelList: IotThingModelRespVO[]
}>()

const message = useMessage()

const opcUaConfig = ref<IotDeviceOpcUaConfigRespVO>({} as IotDeviceOpcUaConfigRespVO)
const configFormRef = ref<InstanceType<typeof DeviceOpcUaConfigForm>>()

/** 是否为不受支持的历史配置：匿名认证、None 安全策略或非 SignAndEncrypt 模式 */
const isUnsupportedConfig = computed(
  () =>
    !!opcUaConfig.value.id &&
    (opcUaConfig.value.authType !== OpcUaAuthTypeEnum.USERNAME ||
      opcUaConfig.value.securityPolicy === 'None' ||
      opcUaConfig.value.securityMode !== OpcUaSecurityModeEnum.SIGN_AND_ENCRYPT)
)

const pointLoading = ref(false)
const pointList = ref<IotDeviceOpcUaPointRespVO[]>([])
const total = ref(0)
const queryParams = reactive<IotDeviceOpcUaPointPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  deviceId: props.device.id,
  nodeId: undefined,
  collectMode: undefined
})
const pointFormRef = ref<InstanceType<typeof DeviceOpcUaPointForm>>()

/** 格式化选项 */
function formatOption(
  options: { value: string | number; label: string }[],
  value?: string | number
) {
  if (value === undefined || value === null || value === '') {
    return '-'
  }
  const option = options.find((item) => item.value === value)
  return option ? option.label : value
}

/** 是否使用 ns= 索引写法 */
function isNamespaceIndexBased(nodeId?: string) {
  return !!nodeId && nodeId.startsWith('ns=')
}

/** 加载连接配置 */
async function getOpcUaConfig() {
  opcUaConfig.value =
    (await getDeviceOpcUaConfig(props.device.id)) || ({} as IotDeviceOpcUaConfigRespVO)
}

/** 编辑连接配置 */
function handleEditConfig() {
  configFormRef.value?.open(opcUaConfig.value)
}

/** 查询点位分页 */
async function getPointPage() {
  pointLoading.value = true
  try {
    const data = await getDeviceOpcUaPointPage(queryParams)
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
  queryParams.nodeId = undefined
  queryParams.collectMode = undefined
  handleQuery()
}

/** 新增或编辑点位 */
function handlePointForm(id?: number) {
  pointFormRef.value?.open(id)
}

/** 删除点位 */
async function handleDeletePoint(row: IotDeviceOpcUaPointRespVO) {
  try {
    await message.delConfirm('确定要删除点位【' + (row.name || row.nodeId) + '】吗？')
  } catch {
    return
  }
  // 发起删除
  await deleteDeviceOpcUaPoint(row.id!)
  message.success('删除成功')
  // 刷新列表
  await getPointPage()
}

/** 初始化 */
onMounted(async () => {
  await getOpcUaConfig()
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

      <ElAlert
        v-if="isUnsupportedConfig"
        title="当前配置不受支持：OPC UA Client 只支持用户名认证（非 None 安全策略 + SignAndEncrypt），网关会拒绝该设备，请编辑为用户名认证并填写凭据别名"
        type="warning"
        show-icon
        :closable="false"
        class="mb-4"
      />

      <!-- 详情展示 -->
      <ElDescriptions :column="3" border direction="horizontal">
        <ElDescriptionsItem label="端点地址" :span="3">
          {{ opcUaConfig.endpointUrl }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="安全策略">
          {{ opcUaConfig.securityPolicy }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="安全模式">{{ opcUaConfig.securityMode }}</ElDescriptionsItem>
        <ElDescriptionsItem label="认证方式">
          {{ formatOption(OpcUaAuthTypeOptions, opcUaConfig.authType) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="凭据别名">
          {{ opcUaConfig.credentialAlias }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="请求超时">
          {{ opcUaConfig.timeout ? `${opcUaConfig.timeout} ms` : '' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="重试间隔">
          {{ opcUaConfig.retryInterval ? `${opcUaConfig.retryInterval} ms` : '' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="状态">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="opcUaConfig.status" />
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
        <ElFormItem label="NodeId" prop="nodeId">
          <ElInput
            v-model="queryParams.nodeId"
            placeholder="请输入 NodeId"
            clearable
            class="!w-200px"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem label="采集方式" prop="collectMode">
          <ElSelect
            v-model="queryParams.collectMode"
            placeholder="请选择采集方式"
            clearable
            class="!w-240px"
          >
            <ElOption
              v-for="item in OpcUaCollectModeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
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
      <ElTable
        v-loading="pointLoading"
        :data="pointList"
        :stripe="true"
        :show-overflow-tooltip="true"
        class="mt-4"
      >
        <ElTableColumn label="属性名称" align="center" prop="name" min-width="120">
          <template #default="scope">
            <span v-if="scope.row.thingModelValid">{{ scope.row.name }}</span>
            <ElTooltip
              v-else
              content="物模型属性已删除或不再是属性，网关会跳过该点位"
              placement="top"
            >
              <span class="text-red-500">物模型已失效</span>
            </ElTooltip>
          </template>
        </ElTableColumn>
        <ElTableColumn label="标识符" align="center" prop="identifier" min-width="120">
          <template #default="scope">
            <ElTag v-if="scope.row.thingModelValid" size="small" type="primary">
              {{ scope.row.identifier }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="NodeId" align="left" prop="nodeId" min-width="260">
          <template #default="scope">
            <!-- 告警图标放在前面：NodeId 过长省略时仍然可见 -->
            <ElTooltip
              v-if="isNamespaceIndexBased(scope.row.nodeId)"
              content="ns= 索引可能随服务端重启变化，建议改为 nsu= 写法"
              placement="top"
            >
              <Icon icon="ep:warning" class="mr-1 text-orange-500" />
            </ElTooltip>
            <span class="font-mono">{{ scope.row.nodeId }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="采集方式" align="center" prop="collectMode" min-width="200">
          <template #default="scope">
            {{ formatOption(OpcUaCollectModeOptions, scope.row.collectMode) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="采集间隔" align="center" prop="collectInterval" min-width="100">
          <template #default="scope"> {{ scope.row.collectInterval }} ms </template>
        </ElTableColumn>
        <ElTableColumn label="是否可写" align="center" prop="writable" min-width="90">
          <template #default="scope">
            <ElTag :type="scope.row.writable ? 'success' : 'info'">
              {{ scope.row.writable ? '可写' : '只读' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="状态" align="center" prop="status" min-width="90">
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
              @click="handleDeletePoint(scope.row)"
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
    <DeviceOpcUaConfigForm ref="configFormRef" :device-id="device.id" @success="getOpcUaConfig" />

    <!-- 点位表单弹窗 -->
    <DeviceOpcUaPointForm
      ref="pointFormRef"
      :device-id="device.id"
      :thing-model-list="thingModelList"
      @success="getPointPage"
    />
  </div>
</template>
