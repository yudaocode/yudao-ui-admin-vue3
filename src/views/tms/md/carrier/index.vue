<!-- TMS 承运商列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsCarrierPageReqVO, TmsCarrierRespVO } from '@/api/tms/md/carrier'
import type { TmsCertExpireRespVO } from '@/api/tms/md/cert'

import {
  deleteCarrier,
  exportCarrier,
  getCarrierPage,
  updateCarrierStatus
} from '@/api/tms/md/carrier'
import { CommonStatusEnum, DICT_TYPE, TmsCertOwnerTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { CertExpireDialog, CertStateTag } from '@/views/tms/md/cert/components'

import CarrierDetail from './modules/detail.vue'
import CarrierForm from './modules/form.vue'

defineOptions({ name: 'TmsCarrier' })

const message = useMessage()

const loading = ref(true)
const list = ref<TmsCarrierRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsCarrierPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  keyword: undefined,
  carrierType: undefined,
  contactMobile: undefined,
  settlementMethod: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof CarrierForm>>()
const detailRef = ref<InstanceType<typeof CarrierDetail>>()
const expireRef = ref<InstanceType<typeof CertExpireDialog>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCarrierPage(queryParams)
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

/** 新增或编辑承运商 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 查看承运商详情，可指定默认页签 */
function handleDetail(id: number, tab?: string) {
  detailRef.value?.open(id, tab)
}

/** 查看证照到期预警 */
function handleExpire() {
  expireRef.value?.open(TmsCertOwnerTypeEnum.CARRIER)
}

/** 修改承运商状态 */
async function handleStatusChange(row: TmsCarrierRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}「${row.name}」吗？`)
    // 发起修改状态
    await updateCarrierStatus({ id: row.id, status: row.status })
    message.success(`${text}成功`)
  } catch {
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 删除承运商 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCarrier(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出承运商 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportCarrier(queryParams)
    download.excel(data, '承运商.xls')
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
      <ElFormItem label="承运商" prop="keyword">
        <ElInput
          v-model="queryParams.keyword"
          class="!w-240px"
          clearable
          placeholder="请输入承运商"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="类型" prop="carrierType">
        <ElSelect
          v-model="queryParams.carrierType"
          class="!w-240px"
          clearable
          placeholder="请选择类型"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_CARRIER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="联系手机" prop="contactMobile">
        <ElInput
          v-model="queryParams.contactMobile"
          class="!w-240px"
          clearable
          placeholder="请输入联系手机"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="结算方式" prop="settlementMethod">
        <ElSelect
          v-model="queryParams.settlementMethod"
          class="!w-240px"
          clearable
          placeholder="请选择结算方式"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_SETTLEMENT_METHOD)"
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
        <ElButton v-hasPermi="['tms:carrier:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton v-hasPermi="['tms:cert:query']" plain type="warning" @click="handleExpire()">
          <Icon class="mr-5px" icon="ep:warning" />
          证照到期预警
        </ElButton>
        <ElButton
          v-hasPermi="['tms:carrier:export']"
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
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" label="承运商编码" prop="code" width="170" />
      <ElTableColumn align="center" label="承运商名称" min-width="180" prop="name">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.name }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="类型" prop="carrierType" width="130">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_CARRIER_TYPE" :value="row.carrierType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="联系人" prop="contactName" width="100" />
      <ElTableColumn align="center" label="联系手机" prop="contactMobile" width="130" />
      <ElTableColumn align="center" label="结算方式" prop="settlementMethod" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_SETTLEMENT_METHOD" :value="row.settlementMethod" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="车辆数" prop="vehicleCount" width="80" />
      <ElTableColumn align="center" label="司机数" prop="driverCount" width="80" />
      <ElTableColumn align="center" label="资质状态" width="180">
        <template #default="{ row }">
          <span class="cursor-pointer" @click="handleDetail(row.id, 'cert')">
            <CertStateTag :remain-days="row.certRemainDays" :state="row.certState" />
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="90">
        <template #default="{ row }">
          <ElSwitch
            v-model="row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :disabled="!checkPermi(['tms:carrier:update'])"
            :inactive-value="CommonStatusEnum.DISABLE"
            @change="handleStatusChange(row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="120">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['tms:carrier:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['tms:carrier:delete']"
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
  <CarrierForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <CarrierDetail ref="detailRef" @change="handleRefresh" />
  <!-- 证照到期预警 -->
  <CertExpireDialog ref="expireRef" @handle="handleCert" />
</template>
