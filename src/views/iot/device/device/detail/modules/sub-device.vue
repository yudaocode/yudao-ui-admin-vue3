<!-- 子设备管理 -->
<script setup lang="ts">
import type { IotDeviceRespVO } from '@/api/iot/device/device'

import {
  bindDeviceGateway,
  getSubDeviceList,
  getUnboundSubDevicePage,
  unbindDeviceGateway
} from '@/api/iot/device/device'
import { DICT_TYPE, DeviceTypeEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { ProductSelect } from '@/views/iot/product/product/components'

const props = defineProps<{
  gatewayId: number
}>()

const message = useMessage()
const { push } = useRouter()

const loading = ref(false)
const subDeviceList = ref<IotDeviceRespVO[]>([])
const selectedIds = ref<number[]>([]) // 勾选的子设备编号

const bindDialogVisible = ref(false)
const bindFormLoading = ref(false)
const bindableDevices = ref<IotDeviceRespVO[]>([])
const bindSelectedIds = ref<number[]>([])
const bindTotal = ref(0)
const bindQueryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  productId: undefined as number | undefined,
  deviceName: ''
})

/** 加载子设备列表 */
async function loadSubDeviceList() {
  loading.value = true
  try {
    subDeviceList.value = await getSubDeviceList(props.gatewayId)
  } finally {
    loading.value = false
  }
}

/** 查看设备详情 */
function openDeviceDetail(id: number) {
  push({ name: 'IoTDeviceDetail', params: { id } })
}

/** 记录勾选的子设备编号 */
function handleSelectionChange(selection: IotDeviceRespVO[]) {
  selectedIds.value = selection.map((item) => item.id)
}

/** 打开绑定弹窗 */
async function openBindDialog() {
  bindSelectedIds.value = []
  bindDialogVisible.value = true
  await getBindableDevicePage()
}

/** 加载可绑定设备分页 */
async function getBindableDevicePage() {
  bindFormLoading.value = true
  try {
    const result = await getUnboundSubDevicePage(bindQueryParams)
    bindableDevices.value = result.list
    bindTotal.value = result.total
  } finally {
    bindFormLoading.value = false
  }
}

/** 重置绑定弹窗搜索条件 */
function resetBindQuery() {
  bindQueryParams.pageNo = 1
  bindQueryParams.productId = undefined
  bindQueryParams.deviceName = ''
  getBindableDevicePage()
}

/** 记录绑定弹窗里勾选的设备编号 */
function handleBindSelectionChange(selection: IotDeviceRespVO[]) {
  bindSelectedIds.value = selection.map((item) => item.id)
}

/** 提交绑定 */
async function handleBindSubmit() {
  if (bindSelectedIds.value.length === 0) {
    message.warning('请选择要绑定的子设备')
    return
  }
  bindFormLoading.value = true
  try {
    await bindDeviceGateway({
      subIds: bindSelectedIds.value,
      gatewayId: props.gatewayId
    })
    message.success('绑定成功')
    bindDialogVisible.value = false
    await loadSubDeviceList()
  } finally {
    bindFormLoading.value = false
  }
}

/** 解绑单个设备 */
async function handleUnbind(id: number) {
  try {
    await message.confirm('确定要解绑该子设备吗？')
  } catch {
    return
  }
  await unbindDeviceGateway({ subIds: [id], gatewayId: props.gatewayId })
  message.success('解绑成功')
  await loadSubDeviceList()
}

/** 批量解绑 */
async function handleUnbindBatch() {
  try {
    await message.confirm(`确定要解绑选中的 ${selectedIds.value.length} 个子设备吗？`)
  } catch {
    return
  }
  await unbindDeviceGateway({ subIds: selectedIds.value, gatewayId: props.gatewayId })
  message.success('批量解绑成功')
  selectedIds.value = []
  await loadSubDeviceList()
}

/** 初始化 */
onMounted(loadSubDeviceList)
</script>

<template>
  <ContentWrap>
    <!-- 操作按钮 -->
    <div class="mb-4">
      <ElButton type="primary" plain @click="openBindDialog" v-hasPermi="['iot:device:update']">
        <Icon icon="ep:plus" class="mr-5px" /> 添加子设备
      </ElButton>
      <ElButton
        type="danger"
        plain
        @click="handleUnbindBatch"
        :disabled="selectedIds.length === 0"
        v-hasPermi="['iot:device:update']"
      >
        <Icon icon="ep:delete" class="mr-5px" /> 批量解绑
      </ElButton>
    </div>

    <!-- 子设备列表 -->
    <ElTable
      v-loading="loading"
      :data="subDeviceList"
      :stripe="true"
      :show-overflow-tooltip="true"
      @selection-change="handleSelectionChange"
    >
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="DeviceName" align="center" prop="deviceName">
        <template #default="{ row }">
          <ElLink type="primary" @click="openDeviceDetail(row.id)">{{ row.deviceName }}</ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注名称" align="center" prop="nickname" />
      <ElTableColumn label="产品名称" align="center" prop="productName" />
      <ElTableColumn label="设备状态" align="center" prop="state">
        <template #default="{ row }">
          <dict-tag :type="DICT_TYPE.IOT_DEVICE_STATE" :value="row.state" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="最后上线时间"
        align="center"
        prop="onlineTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="120px">
        <template #default="{ row }">
          <ElButton link type="primary" @click="openDeviceDetail(row.id)"> 查看 </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleUnbind(row.id)"
            v-hasPermi="['iot:device:update']"
          >
            解绑
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 添加子设备弹窗 -->
  <Dialog title="添加子设备" v-model="bindDialogVisible" width="900px">
    <ContentWrap>
      <!-- 搜索区域 -->
      <ElForm :model="bindQueryParams" ref="bindQueryFormRef" :inline="true" class="-mb-15px">
        <ElFormItem label="产品" prop="productId">
          <ProductSelect
            v-model="bindQueryParams.productId"
            :device-type="DeviceTypeEnum.GATEWAY_SUB"
            class="!w-200px"
          />
        </ElFormItem>
        <ElFormItem label="设备名称" prop="deviceName">
          <ElInput
            v-model="bindQueryParams.deviceName"
            placeholder="请输入设备名称"
            clearable
            class="!w-200px"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="getBindableDevicePage">
            <Icon icon="ep:search" class="mr-5px" /> 搜索
          </ElButton>
          <ElButton @click="resetBindQuery">
            <Icon icon="ep:refresh" class="mr-5px" /> 重置
          </ElButton>
        </ElFormItem>
      </ElForm>
    </ContentWrap>

    <ContentWrap>
      <!-- 分页表格 -->
      <ElTable
        ref="bindTableRef"
        v-loading="bindFormLoading"
        :data="bindableDevices"
        :stripe="true"
        :show-overflow-tooltip="true"
        @selection-change="handleBindSelectionChange"
        max-height="400px"
      >
        <ElTableColumn type="selection" width="55" />
        <ElTableColumn label="DeviceName" align="center" prop="deviceName" />
        <ElTableColumn label="备注名称" align="center" prop="nickname" />
        <ElTableColumn label="产品名称" align="center" prop="productName" />
        <ElTableColumn label="设备状态" align="center" prop="state">
          <template #default="{ row }">
            <dict-tag :type="DICT_TYPE.IOT_DEVICE_STATE" :value="row.state" />
          </template>
        </ElTableColumn>
      </ElTable>

      <!-- 分页组件 -->
      <Pagination
        v-model:page="bindQueryParams.pageNo"
        v-model:limit="bindQueryParams.pageSize"
        :total="bindTotal"
        @pagination="getBindableDevicePage"
      />
    </ContentWrap>

    <template #footer>
      <ElButton type="primary" @click="handleBindSubmit" :loading="bindFormLoading">
        确定（已选 {{ bindSelectedIds.length }} 个）
      </ElButton>
      <ElButton @click="bindDialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
