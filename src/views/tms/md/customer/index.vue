<!-- TMS 货主列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsCustomerPageReqVO, TmsCustomerRespVO } from '@/api/tms/md/customer'

import {
  deleteCustomer,
  exportCustomer,
  getCustomerPage,
  updateCustomerStatus
} from '@/api/tms/md/customer'
import { CommonStatusEnum, DICT_TYPE, TmsSettlementMethodEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatFenToYuan } from '@/utils/number'
import { UserSelect } from '@/views/system/user/components'

import CustomerDetail from './modules/detail.vue'
import CustomerForm from './modules/form.vue'

defineOptions({ name: 'TmsCustomer' })

const message = useMessage()

const loading = ref(true)
const list = ref<TmsCustomerRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsCustomerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  keyword: undefined,
  contactMobile: undefined,
  settlementMethod: undefined,
  principalUserId: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof CustomerForm>>()
const detailRef = ref<InstanceType<typeof CustomerDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCustomerPage(queryParams)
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

/** 修改货主状态 */
async function handleStatus(row: TmsCustomerRespVO) {
  const status =
    row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  const text = status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}「${row.name}」吗？`)
  } catch {
    return
  }
  // 发起修改状态
  await updateCustomerStatus({ id: row.id, status })
  message.success(`${text}成功`)
  // 刷新列表
  await handleRefresh()
}

/** 删除货主 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCustomer(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出货主 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportCustomer(queryParams)
    download.excel(data, '货主.xls')
  } finally {
    exportLoading.value = false
  }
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
      <ElFormItem label="货主名称" prop="keyword">
        <ElInput
          v-model="queryParams.keyword"
          class="!w-200px"
          clearable
          placeholder="请输入货主名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="联系手机" prop="contactMobile">
        <ElInput
          v-model="queryParams.contactMobile"
          class="!w-200px"
          clearable
          placeholder="请输入联系手机"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="结算方式" prop="settlementMethod">
        <ElSelect
          v-model="queryParams.settlementMethod"
          class="!w-200px"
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
      <ElFormItem label="业务员" prop="principalUserId">
        <UserSelect v-model="queryParams.principalUserId" class="!w-200px" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" class="!w-200px" clearable placeholder="请选择状态">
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
        <ElButton
          v-hasPermi="['tms:customer:create']"
          plain
          type="primary"
          @click="formRef?.open()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton
          v-hasPermi="['tms:customer:export']"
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
      <ElTableColumn align="center" label="货主编码" prop="code" width="170" />
      <ElTableColumn align="center" label="货主名称" min-width="180" prop="name">
        <template #default="{ row }">
          <ElButton link type="primary" @click="detailRef?.open(row.id)">{{ row.name }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="联系人" prop="contactName" width="100" />
      <ElTableColumn align="center" label="联系手机" prop="contactMobile" width="130" />
      <ElTableColumn align="center" label="结算方式" prop="settlementMethod" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_SETTLEMENT_METHOD" :value="row.settlementMethod" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="账期" width="90">
        <template #default="{ row }">
          {{
            row.settlementMethod === TmsSettlementMethodEnum.MONTHLY
              ? `${row.accountPeriodDays} 天`
              : '-'
          }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="授信额度(元)" width="140">
        <template #default="{ row }">
          <span v-if="row.creditLimit === undefined || row.creditLimit === null">不控制</span>
          <span v-else-if="row.creditLimit === 0">0.00（不允许赊欠）</span>
          <span v-else>{{ formatFenToYuan(row.creditLimit) }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="业务员" prop="principalUserName" width="100" />
      <ElTableColumn align="center" label="协同账号" width="100">
        <template #default="{ row }">
          <ElButton link type="primary" @click="detailRef?.open(row.id, 'account')">
            {{ row.partyUserCount ? `${row.partyUserCount} 个` : '未开通' }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="80">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="230">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['tms:customer:update']"
            link
            type="primary"
            @click="formRef?.open(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['tms:customer:query']"
            link
            type="primary"
            @click="detailRef?.open(row.id, 'address')"
          >
            地址簿
          </ElButton>
          <ElButton
            v-hasPermi="['tms:customer:update']"
            link
            type="primary"
            @click="handleStatus(row)"
          >
            {{ row.status === CommonStatusEnum.ENABLE ? '停用' : '启用' }}
          </ElButton>
          <ElButton
            v-hasPermi="['tms:customer:delete']"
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
  <CustomerForm ref="formRef" @success="handleRefresh" />
  <!-- 详情抽屉 -->
  <CustomerDetail ref="detailRef" @change="handleRefresh" />
</template>
