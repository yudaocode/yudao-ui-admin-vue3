<!-- TMS 价格协议列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  TmsPriceAgreementPageReqVO,
  TmsPriceAgreementRespVO
} from '@/api/tms/order/price-agreement'

import {
  deletePriceAgreement,
  exportPriceAgreement,
  getPriceAgreementPage,
  updatePriceAgreementStatus
} from '@/api/tms/order/price-agreement'
import { CommonStatusEnum, DICT_TYPE, TmsFeeDirectionEnum } from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDate } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { CarrierSelect } from '@/views/tms/md/carrier/components'
import { CustomerSelect } from '@/views/tms/md/customer/components'

import PriceAgreementDetail from './modules/detail.vue'
import PriceAgreementForm from './modules/form.vue'

defineOptions({ name: 'TmsPriceAgreement' })

const EXPIRING_DAYS = 30 // 临期提醒天数

const message = useMessage()

const loading = ref(true)
const list = ref<TmsPriceAgreementRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsPriceAgreementPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  direction: TmsFeeDirectionEnum.RECEIVABLE,
  no: undefined,
  name: undefined,
  partnerId: undefined,
  status: undefined,
  effectiveDate: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof PriceAgreementForm>>()
const detailRef = ref<InstanceType<typeof PriceAgreementDetail>>()
const isReceivable = computed(() => queryParams.direction === TmsFeeDirectionEnum.RECEIVABLE)

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPriceAgreementPage(queryParams)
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

/** 切换协议方向 */
function handleDirectionChange() {
  queryParams.partnerId = undefined
  handleQuery()
}

/** 新增或编辑价格协议 */
function handleForm(direction: number, id?: number) {
  return formRef.value?.open(direction, id)
}

/** 查看价格协议详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 距离失效的天数，已过期为负数 */
function getRemainDays(row: TmsPriceAgreementRespVO) {
  const today = new Date(`${formatDate(new Date(), 'YYYY-MM-DD')}T00:00:00`)
  const end = new Date(`${row.effectiveEndDate}T00:00:00`)
  return Math.round((end.getTime() - today.getTime()) / 86_400_000)
}

/** 启用或停用协议；调价时停用旧协议，再新建协议 */
async function handleStatusChange(row: TmsPriceAgreementRespVO) {
  const enable = row.status === CommonStatusEnum.ENABLE
  const text = enable ? '启用' : '停用'
  const tip = enable
    ? '启用后不能修改或删除；与同一往来对象已启用的协议日期重叠时会被拒绝，需要先停用旧协议。'
    : '停用只影响后续试算，已保存的金额不变。'
  try {
    await message.confirm(`确认${text}「${row.no}」吗？${tip}`)
    // 发起修改状态
    await updatePriceAgreementStatus({ id: row.id, status: row.status })
    message.success(`${text}成功`)
  } catch {
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 删除价格协议 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePriceAgreement(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出价格协议 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportPriceAgreement(queryParams)
    download.excel(data, '价格协议.xls')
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
      <ElFormItem label="协议编号" prop="no">
        <ElInput
          v-model="queryParams.no"
          class="!w-240px"
          clearable
          placeholder="请输入协议编号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="协议名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入协议名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem :label="isReceivable ? '货主' : '承运商'" prop="partnerId">
        <CustomerSelect
          v-if="isReceivable"
          v-model="queryParams.partnerId"
          class="!w-240px"
          include-disabled
        />
        <CarrierSelect v-else v-model="queryParams.partnerId" class="!w-240px" include-disabled />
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
      <ElFormItem label="有效期" prop="effectiveDate">
        <ElDatePicker
          v-model="queryParams.effectiveDate"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD"
        />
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
          v-hasPermi="['tms:price-agreement:create']"
          plain
          type="primary"
          @click="handleForm(queryParams.direction!)"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton
          v-hasPermi="['tms:price-agreement:export']"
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
    <ElTabs v-model="queryParams.direction" @tab-change="handleDirectionChange">
      <ElTabPane :name="TmsFeeDirectionEnum.RECEIVABLE" label="应收协议（货主）" />
      <ElTabPane :name="TmsFeeDirectionEnum.PAYABLE" label="应付协议（承运商）" />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" label="协议编号" width="180">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="协议名称" prop="name" min-width="180" />
      <ElTableColumn align="center" label="往来对象" prop="partnerName" min-width="160" />
      <ElTableColumn align="center" label="有效期" width="260">
        <template #default="{ row }">
          <div>{{ row.effectiveStartDate }} ~ {{ row.effectiveEndDate }}</div>
          <ElTag v-if="getRemainDays(row) < 0" type="info">已过期</ElTag>
          <ElTag v-else-if="getRemainDays(row) <= EXPIRING_DAYS" type="warning">
            {{ getRemainDays(row) }} 天后到期
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="90">
        <template #default="{ row }">
          <ElSwitch
            v-model="row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :disabled="!checkPermi(['tms:price-agreement:update-status'])"
            :inactive-value="CommonStatusEnum.DISABLE"
            @change="handleStatusChange(row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="120">
        <template #default="{ row }">
          <ElButton
            v-if="row.status === CommonStatusEnum.DISABLE"
            v-hasPermi="['tms:price-agreement:update']"
            link
            type="primary"
            @click="handleForm(row.direction, row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="row.status === CommonStatusEnum.DISABLE"
            v-hasPermi="['tms:price-agreement:delete']"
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
  <PriceAgreementForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <PriceAgreementDetail ref="detailRef" />
</template>
