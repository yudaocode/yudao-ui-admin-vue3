<!-- TMS 车辆列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsCertExpireRespVO } from '@/api/tms/md/cert'
import type { TmsVehiclePageReqVO, TmsVehicleRespVO } from '@/api/tms/md/vehicle'

import {
  deleteVehicle,
  exportVehicle,
  getVehiclePage,
  updateVehicleStatus
} from '@/api/tms/md/vehicle'
import { CommonStatusEnum, DICT_TYPE, TmsCertOwnerTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatCount } from '@/utils/number'
import { checkPermi } from '@/utils/permission'
import { CarrierSelect } from '@/views/tms/md/carrier/components'
import { CertExpireDialog, CertStateTag } from '@/views/tms/md/cert/components'

import VehicleDetail from './modules/detail.vue'
import VehicleForm from './modules/form.vue'

defineOptions({ name: 'TmsVehicle' })

const message = useMessage()

const loading = ref(true)
const list = ref<TmsVehicleRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsVehiclePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  plateNo: undefined,
  vehicleCategory: undefined,
  ownershipType: undefined,
  carrierId: undefined,
  vehicleType: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof VehicleForm>>()
const detailRef = ref<InstanceType<typeof VehicleDetail>>()
const expireRef = ref<InstanceType<typeof CertExpireDialog>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getVehiclePage(queryParams)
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
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑车辆 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 查看车辆详情，可指定默认页签 */
function handleDetail(id: number, tab?: string) {
  detailRef.value?.open(id, tab)
}

/** 查看证照到期预警 */
function handleExpire() {
  expireRef.value?.open(TmsCertOwnerTypeEnum.VEHICLE)
}

/** 修改车辆状态 */
async function handleStatusChange(row: TmsVehicleRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}「${row.plateNo}」吗？`)
    // 发起修改状态
    await updateVehicleStatus({ id: row.id, status: row.status })
    message.success(`${text}成功`)
  } catch {
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 删除车辆 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteVehicle(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出车辆 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportVehicle(queryParams)
    download.excel(data, '车辆.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 从预警进入证照维护 */
function handleCert(row: TmsCertExpireRespVO) {
  detailRef.value?.open(row.ownerId, 'cert')
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="90px"
    >
      <ElFormItem label="车牌号" prop="plateNo">
        <ElInput
          v-model="queryParams.plateNo"
          class="!w-240px"
          clearable
          placeholder="请输入车牌号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="类别" prop="vehicleCategory">
        <ElSelect
          v-model="queryParams.vehicleCategory"
          class="!w-240px"
          clearable
          placeholder="请选择类别"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_VEHICLE_CATEGORY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="归属" prop="ownershipType">
        <ElSelect
          v-model="queryParams.ownershipType"
          class="!w-240px"
          clearable
          placeholder="请选择归属"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_OWNERSHIP_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="承运商" prop="carrierId">
        <CarrierSelect v-model="queryParams.carrierId" class="!w-240px" include-disabled />
      </ElFormItem>
      <ElFormItem label="车型" prop="vehicleType">
        <ElSelect
          v-model="queryParams.vehicleType"
          class="!w-240px"
          clearable
          placeholder="请选择车型"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_VEHICLE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="请选择状态">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['tms:vehicle:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton v-hasPermi="['tms:cert:query']" plain type="warning" @click="handleExpire()">
          <Icon class="mr-5px" icon="ep:warning" />
          证照到期预警
        </ElButton>
        <ElButton
          v-hasPermi="['tms:vehicle:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn align="center" label="车牌号" prop="plateNo" width="130">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">
            {{ row.plateNo }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="车牌颜色" prop="plateColor" width="90">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_PLATE_COLOR" :value="row.plateColor" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="类别" prop="vehicleCategory" width="80">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_VEHICLE_CATEGORY" :value="row.vehicleCategory" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="归属" prop="ownershipType" width="80">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_OWNERSHIP_TYPE" :value="row.ownershipType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="承运商" prop="carrierName" min-width="160" />
      <ElTableColumn align="center" label="车型" prop="vehicleType" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_VEHICLE_TYPE" :value="row.vehicleType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="车长(米)" prop="vehicleLength" width="90" />
      <ElTableColumn align="right" label="核载(吨)" prop="loadWeight" width="100">
        <template #default="{ row }">
          {{ formatCount(row.loadWeight) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="核载(方)" prop="loadVolume" width="100">
        <template #default="{ row }">
          {{ formatCount(row.loadVolume) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="证照状态" width="180">
        <template #default="{ row }">
          <ElTooltip :content="row.reasons?.join('；')" :disabled="!row.reasons?.length">
            <span class="cursor-pointer" @click="handleDetail(row.id, 'cert')">
              <CertStateTag :remain-days="row.certRemainDays" :state="row.certState" />
            </span>
          </ElTooltip>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="派单资格" width="100">
        <template #default="{ row }">
          <ElTag :type="row.dispatchable ? 'success' : 'danger'">
            {{ row.dispatchable ? '可派' : '禁派' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="90">
        <template #default="{ row }">
          <ElSwitch
            v-model="row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :disabled="!checkPermi(['tms:vehicle:update'])"
            :inactive-value="CommonStatusEnum.DISABLE"
            @change="handleStatusChange(row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="120">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['tms:vehicle:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['tms:vehicle:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <VehicleForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <VehicleDetail ref="detailRef" @change="handleRefresh" />
  <!-- 证照到期预警 -->
  <CertExpireDialog ref="expireRef" @handle="handleCert" />
</template>
