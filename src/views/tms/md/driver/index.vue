<!-- TMS 司机列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsCertExpireRespVO } from '@/api/tms/md/cert'
import type { TmsDriverPageReqVO, TmsDriverRespVO } from '@/api/tms/md/driver'

import { deleteDriver, exportDriver, getDriverPage, updateDriverStatus } from '@/api/tms/md/driver'
import { unbindPartyUser } from '@/api/tms/md/party-user'
import {
  CommonStatusEnum,
  DICT_TYPE,
  TmsCertOwnerTypeEnum,
  TmsDriverAccountStateOptions,
  TmsPartyTypeEnum
} from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { CarrierSelect } from '@/views/tms/md/carrier/components'
import { CertExpireDialog, CertStateTag } from '@/views/tms/md/cert/components'
import { PartyUserForm } from '@/views/tms/md/party-user/components'

import DriverDetail from './modules/detail.vue'
import DriverForm from './modules/form.vue'

defineOptions({ name: 'TmsDriver' })

const message = useMessage()

const loading = ref(true)
const list = ref<TmsDriverRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsDriverPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  mobile: undefined,
  ownershipType: undefined,
  carrierId: undefined,
  licenseType: undefined,
  accountState: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof DriverForm>>()
const detailRef = ref<InstanceType<typeof DriverDetail>>()
const expireRef = ref<InstanceType<typeof CertExpireDialog>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDriverPage(queryParams)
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

/** 新增或编辑司机 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 查看司机详情，可指定默认页签 */
function handleDetail(id: number, tab?: string) {
  detailRef.value?.open(id, tab)
}

/** 查看证照到期预警 */
function handleExpire() {
  expireRef.value?.open(TmsCertOwnerTypeEnum.DRIVER)
}

/** 登录账号状态，缺省为未开通 */
function getAccountState(row: TmsDriverRespVO) {
  return (
    TmsDriverAccountStateOptions.find((item) => item.value === row.accountState) ||
    TmsDriverAccountStateOptions[0]
  )
}

const partyUserFormRef = ref<InstanceType<typeof PartyUserForm>>()

/** 绑定登录账号 */
function handleBindAccount(driverId: number) {
  partyUserFormRef.value?.open(driverId)
}

/** 解绑登录账号 */
async function handleUnbindAccount(row: TmsDriverRespVO) {
  if (!row.partyUserId) {
    return
  }
  const accountName = row.accountUserName || row.name
  try {
    await message.confirm(
      `确认解绑「${accountName}」的登录账号吗？解绑后该账号立即无法访问司机端。`
    )
  } catch {
    return
  }
  // 发起解绑
  await unbindPartyUser(row.partyUserId)
  message.success('解绑成功')
  await handleRefresh()
}

/** 修改司机状态 */
async function handleStatusChange(row: TmsDriverRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}「${row.name}」吗？`)
    // 发起修改状态
    await updateDriverStatus({ id: row.id, status: row.status })
    message.success(`${text}成功`)
  } catch {
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 删除司机 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDriver(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出司机 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportDriver(queryParams)
    download.excel(data, '司机.xls')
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
      <ElFormItem label="姓名" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入姓名"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="手机号" prop="mobile">
        <ElInput
          v-model="queryParams.mobile"
          class="!w-240px"
          clearable
          placeholder="请输入手机号"
          @keyup.enter="handleQuery"
        />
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
      <ElFormItem label="准驾车型" prop="licenseType">
        <ElSelect
          v-model="queryParams.licenseType"
          class="!w-240px"
          clearable
          placeholder="请选择准驾车型"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.TMS_LICENSE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="登录账号" prop="accountState">
        <ElSelect
          v-model="queryParams.accountState"
          class="!w-240px"
          clearable
          placeholder="请选择登录账号"
        >
          <ElOption
            v-for="item in TmsDriverAccountStateOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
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
        <ElButton v-hasPermi="['tms:driver:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton v-hasPermi="['tms:cert:query']" plain type="warning" @click="handleExpire()">
          <Icon class="mr-5px" icon="ep:warning" />
          证照到期预警
        </ElButton>
        <ElButton
          v-hasPermi="['tms:driver:export']"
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
      <ElTableColumn align="center" label="姓名" prop="name" width="110">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.name }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="手机号" prop="mobile" width="130" />
      <ElTableColumn align="center" label="身份证号" prop="idCardNo" width="180" />
      <ElTableColumn align="center" label="归属" prop="ownershipType" width="80">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_OWNERSHIP_TYPE" :value="row.ownershipType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="承运商" prop="carrierName" min-width="160" />
      <ElTableColumn align="center" label="准驾车型" prop="licenseType" width="90" />
      <ElTableColumn align="center" label="默认车辆" prop="defaultVehiclePlateNo" width="120" />
      <ElTableColumn align="center" label="证照状态" width="180">
        <template #default="{ row }">
          <ElTooltip :content="row.reasons?.join('；')" :disabled="!row.reasons?.length">
            <span class="cursor-pointer" @click="handleDetail(row.id, 'cert')">
              <CertStateTag :remain-days="row.certRemainDays" :state="row.certState" />
            </span>
          </ElTooltip>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="登录账号" width="110">
        <template #default="{ row }">
          <ElTooltip :disabled="!row.mobileMismatch" content="手机号与绑定账号不一致">
            <span class="cursor-pointer" @click="handleDetail(row.id, 'account')">
              <ElTag :type="getAccountState(row).type">
                {{ getAccountState(row).label }}{{ row.mobileMismatch ? ' !' : '' }}
              </ElTag>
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
            :disabled="!checkPermi(['tms:driver:update'])"
            :inactive-value="CommonStatusEnum.DISABLE"
            @change="handleStatusChange(row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="190">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['tms:driver:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="!row.partyUserId"
            v-hasPermi="['tms:party-user:bind']"
            link
            type="primary"
            @click="handleBindAccount(row.id)"
          >
            绑定账号
          </ElButton>
          <ElButton
            v-else
            v-hasPermi="['tms:party-user:bind']"
            link
            type="warning"
            @click="handleUnbindAccount(row)"
          >
            解绑账号
          </ElButton>
          <ElButton
            v-hasPermi="['tms:driver:delete']"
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
  <DriverForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <DriverDetail ref="detailRef" @change="handleRefresh" />
  <!-- 证照到期预警 -->
  <CertExpireDialog ref="expireRef" @handle="handleCert" />
  <!-- 绑定登录账号 -->
  <PartyUserForm
    ref="partyUserFormRef"
    :party-type="TmsPartyTypeEnum.DRIVER"
    @success="handleRefresh"
  />
</template>
