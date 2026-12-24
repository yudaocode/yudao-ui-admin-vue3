<!-- 设备列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { IotDevicePageReqVO, IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotDeviceGroupRespVO } from '@/api/iot/device/group'
import type { IotProductRespVO } from '@/api/iot/product/product'

import {
  deleteDevice,
  deleteDeviceList,
  exportDevice,
  getDevicePage
} from '@/api/iot/device/device'
import { getSimpleDeviceGroupList } from '@/api/iot/device/group'
import { getSimpleProductList } from '@/api/iot/product/product'
import defaultPicUrl from '@/assets/iot/device.png'
import defaultIconUrl from '@/assets/iot/card-fill.svg'
import { CommonStatusEnum, DICT_TYPE, DeviceStateEnum } from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { parseId } from '@/utils'

import { DeviceForm } from './components'
import DeviceGroupForm from './modules/group-form.vue'
import DeviceImportForm from './modules/import-form.vue'

defineOptions({ name: 'IoTDevice' })

const message = useMessage()
const route = useRoute()
const { push } = useRouter()

const loading = ref(true)
const list = ref<IotDeviceRespVO[]>([])
const total = ref(0)
const queryParams = reactive<IotDevicePageReqVO>({
  pageNo: 1,
  pageSize: 12,
  deviceName: undefined,
  productId: undefined,
  deviceType: undefined,
  nickname: undefined,
  status: undefined,
  groupId: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const products = ref<IotProductRespVO[]>([])
const deviceGroups = ref<IotDeviceGroupRespVO[]>([])
const checkedIds = ref<number[]>([])
const viewMode = ref<'card' | 'list'>('card') // 视图模式：card 卡片；list 列表
const formRef = ref<InstanceType<typeof DeviceForm>>()
const groupFormRef = ref<InstanceType<typeof DeviceGroupForm>>()
const importFormRef = ref<InstanceType<typeof DeviceImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDevicePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value!.resetFields()
  checkedIds.value = [] // 清空勾选
  handleQuery()
}

/** 新增或编辑设备 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 查看设备详情 */
function handleDetail(id: number) {
  push({ name: 'IoTDeviceDetail', params: { id } })
}

/** 查看产品详情 */
function openProductDetail(productId: number) {
  push({ name: 'IoTProductDetail', params: { id: productId } })
}

/** 删除设备 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDevice(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的设备编号 */
function handleRowCheckboxChange(rows: IotDeviceRespVO[]) {
  checkedIds.value = rows.map((item) => item.id)
}

/** 批量删除设备 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteDeviceList(checkedIds.value)
  checkedIds.value = []
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导入设备 */
function handleImport() {
  importFormRef.value!.open()
}

/** 添加设备到分组 */
function openGroupForm() {
  groupFormRef.value!.open(checkedIds.value)
}

/** 查看设备物模型数据 */
function openModel(id: number) {
  push({ name: 'IoTDeviceDetail', params: { id }, query: { tab: 'model' } })
}

/** 查看设备消息日志 */
function openLog(id: number) {
  push({ name: 'IoTDeviceDetail', params: { id }, query: { tab: 'log' } })
}

/** 导出设备 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportDevice(queryParams)
    download.excel(data, '物联网设备.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  // 处理 productId 参数
  const { productId } = route.query
  if (productId) {
    queryParams.productId = parseId(productId)
  }
  await handleRefresh()
  products.value = await getSimpleProductList()
  deviceGroups.value = await getSimpleDeviceGroupList()
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="产品" prop="productId">
        <ElSelect
          v-model="queryParams.productId"
          placeholder="请选择产品"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="product in products"
            :key="product.id"
            :label="product.name"
            :value="product.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="DeviceName" prop="deviceName">
        <ElInput
          v-model="queryParams.deviceName"
          placeholder="请输入 DeviceName"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="备注名称" prop="nickname">
        <ElInput
          v-model="queryParams.nickname"
          placeholder="请输入备注名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="设备类型" prop="deviceType">
        <ElSelect
          v-model="queryParams.deviceType"
          placeholder="请选择设备类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="设备状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择设备状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_DEVICE_STATE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="设备分组" prop="groupId">
        <ElSelect
          v-model="queryParams.groupId"
          placeholder="请选择设备分组"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="group in deviceGroups.filter((item) => item.status === CommonStatusEnum.ENABLE)"
            :key="group.id"
            :label="group.name"
            :value="group.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem class="float-right !mr-0 !mb-0">
        <ElButtonGroup>
          <ElButton :type="viewMode === 'card' ? 'primary' : 'default'" @click="viewMode = 'card'">
            <Icon icon="ep:grid" />
          </ElButton>
          <ElButton :type="viewMode === 'list' ? 'primary' : 'default'" @click="viewMode = 'list'">
            <Icon icon="ep:list" />
          </ElButton>
        </ElButtonGroup>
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
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['iot:device:create']">
          <Icon icon="ep:plus" class="mr-5px" />
          新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['iot:device:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
        <ElButton type="warning" plain @click="handleImport" v-hasPermi="['iot:device:import']">
          <Icon icon="ep:upload" /> 导入
        </ElButton>
        <ElButton
          type="primary"
          plain
          @click="openGroupForm"
          :disabled="checkedIds.length === 0"
          v-hasPermi="['iot:device:update']"
        >
          <Icon icon="ep:folder-add" class="mr-5px" /> 添加到分组
        </ElButton>
        <ElButton
          type="danger"
          plain
          @click="handleDeleteBatch"
          :disabled="checkedIds.length === 0"
          v-hasPermi="['iot:device:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <template v-if="viewMode === 'card'">
      <ElRow :gutter="16">
        <ElCol v-for="item in list" :key="item.id" :xs="24" :sm="12" :md="12" :lg="6" class="mb-4">
          <ElCard
            class="h-full transition-colors relative overflow-hidden"
            :body-style="{ padding: '0' }"
          >
            <!-- 添加渐变背景层 -->
            <div
              class="absolute top-0 left-0 right-0 h-[50px] pointer-events-none"
              :class="[
                item.state === DeviceStateEnum.ONLINE
                  ? 'bg-gradient-to-b from-[#eefaff] to-transparent'
                  : 'bg-gradient-to-b from-[#fff1f1] to-transparent'
              ]"
            >
            </div>
            <div class="p-4 relative">
              <!-- 标题区域 -->
              <div class="flex items-center mb-3">
                <div class="mr-2.5 flex items-center">
                  <ElImage :src="defaultIconUrl" class="w-[18px] h-[18px]" />
                </div>
                <div
                  class="text-[16px] font-600 flex-1 overflow-hidden text-ellipsis whitespace-nowrap"
                  >{{ item.deviceName }}</div
                >
                <!-- 添加设备状态标签 -->
                <div class="inline-flex items-center">
                  <div
                    class="w-1 h-1 rounded-full mr-1.5"
                    :class="
                      item.state === DeviceStateEnum.ONLINE
                        ? 'bg-[var(--el-color-success)]'
                        : 'bg-[var(--el-color-danger)]'
                    "
                  >
                  </div>
                  <ElText
                    class="!text-xs font-bold"
                    :type="item.state === DeviceStateEnum.ONLINE ? 'success' : 'danger'"
                  >
                    {{ getDictLabel(DICT_TYPE.IOT_DEVICE_STATE, item.state) }}
                  </ElText>
                </div>
              </div>

              <!-- 信息区域 -->
              <div class="flex items-center text-[14px]">
                <div class="flex-1">
                  <div class="mb-2.5 last:mb-0">
                    <span class="text-[#717c8e] mr-2.5">所属产品</span>
                    <ElLink class="text-[#0070ff]" @click="openProductDetail(item.productId)">
                      {{ products.find((p) => p.id === item.productId)?.name }}
                    </ElLink>
                  </div>
                  <div class="mb-2.5 last:mb-0">
                    <span class="text-[#717c8e] mr-2.5">设备类型</span>
                    <DictTag :type="DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE" :value="item.deviceType" />
                  </div>
                  <div class="mb-2.5 last:mb-0">
                    <span class="text-[#717c8e] mr-2.5">备注名称</span>
                    <span
                      class="text-[var(--el-text-color-primary)] inline-block align-middle overflow-hidden text-ellipsis whitespace-nowrap max-w-[130px]"
                    >
                      {{ item.nickname || item.deviceName }}
                    </span>
                  </div>
                </div>
                <div class="w-[100px] h-[100px]">
                  <ElImage :src="defaultPicUrl" class="w-full h-full" />
                </div>
              </div>

              <!-- 分隔线 -->
              <ElDivider class="!my-3" />

              <!-- 按钮 -->
              <div class="flex items-center px-0">
                <ElButton
                  class="flex-1 !px-2 !h-[32px] text-[13px]"
                  type="primary"
                  plain
                  @click="handleForm(item.id)"
                  v-hasPermi="['iot:device:update']"
                >
                  <Icon icon="ep:edit-pen" class="mr-1" />
                  编辑
                </ElButton>
                <ElButton
                  class="flex-1 !px-2 !h-[32px] !ml-[10px] text-[13px]"
                  type="warning"
                  plain
                  @click="handleDetail(item.id)"
                >
                  <Icon icon="ep:view" class="mr-1" />
                  详情
                </ElButton>
                <ElButton
                  class="flex-1 !px-2 !h-[32px] !ml-[10px] text-[13px]"
                  type="info"
                  plain
                  @click="openModel(item.id)"
                >
                  <Icon icon="ep:tickets" class="mr-1" />
                  数据
                </ElButton>
                <div class="mx-[10px] h-[20px] w-[1px] bg-[#dcdfe6]"></div>
                <ElButton
                  class="!px-2 !h-[32px] text-[13px]"
                  type="danger"
                  plain
                  @click="handleDelete(item.id)"
                  v-hasPermi="['iot:device:delete']"
                >
                  <Icon icon="ep:delete" />
                </ElButton>
              </div>
            </div>
          </ElCard>
        </ElCol>
      </ElRow>
    </template>

    <!-- 列表视图 -->
    <ElTable
      v-else
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      @selection-change="handleRowCheckboxChange"
    >
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="DeviceName" align="center" prop="deviceName">
        <template #default="scope">
          <ElLink @click="handleDetail(scope.row.id)">{{ scope.row.deviceName }}</ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注名称" align="center" prop="nickname" />
      <ElTableColumn label="所属产品" align="center" prop="productId">
        <template #default="scope">
          <ElLink @click="openProductDetail(scope.row.productId)">
            {{ products.find((p) => p.id === scope.row.productId)?.name }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="设备类型" align="center" prop="deviceType">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE" :value="scope.row.deviceType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="所属分组" align="center" prop="groupId">
        <template #default="scope">
          <template v-if="scope.row.groupIds?.length">
            <ElTag v-for="id in scope.row.groupIds" :key="id" class="ml-5px" size="small">
              {{ deviceGroups.find((g) => g.id === id)?.name }}
            </ElTag>
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn label="设备状态" align="center" prop="state">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.IOT_DEVICE_STATE" :value="scope.row.state" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="最后上线时间"
        align="center"
        prop="onlineTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" min-width="120px">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row.id)"
            v-hasPermi="['iot:device:query']"
          >
            查看
          </ElButton>
          <ElButton link type="primary" @click="openLog(scope.row.id)"> 日志 </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['iot:device:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['iot:device:delete']"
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
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <DeviceForm ref="formRef" @success="handleRefresh" />
  <!-- 添加到分组弹窗 -->
  <DeviceGroupForm ref="groupFormRef" @success="handleRefresh" />
  <!-- 导入弹窗 -->
  <DeviceImportForm ref="importFormRef" @success="handleRefresh" />
</template>
