<!-- TMS 异常理赔列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsExceptionPageReqVO, TmsExceptionRespVO } from '@/api/tms/transit/exception'

import { closeException, getExceptionPage, revokeException } from '@/api/tms/transit/exception'
import { DICT_TYPE, TmsExceptionStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { formatFenToYuan } from '@/utils/number'
import { checkPermi } from '@/utils/permission'

import { ExceptionDetail, ExceptionReportForm } from './components'
import ExceptionAdjudicateForm from './modules/adjudicate-form.vue'

defineOptions({ name: 'TmsException' })

const message = useMessage()

const loading = ref(true)
const list = ref<TmsExceptionRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsExceptionPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  orderNo: undefined,
  tripNo: undefined,
  type: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const activeStatus = ref('all')
const feeVisible = checkPermi(['tms:fee:query']) // 是否可见费用
const reportFormRef = ref<InstanceType<typeof ExceptionReportForm>>()
const adjudicateFormRef = ref<InstanceType<typeof ExceptionAdjudicateForm>>()
const detailRef = ref<InstanceType<typeof ExceptionDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getExceptionPage(queryParams)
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

/** 切换状态页签 */
function handleTabChange() {
  queryParams.status = activeStatus.value === 'all' ? undefined : Number(activeStatus.value)
  handleQuery()
}

/** 上报异常 */
function handleForm() {
  return reportFormRef.value?.open()
}

/** 异常定责 */
function handleAdjudicate(id: number) {
  return adjudicateFormRef.value?.open(id)
}

/** 查看异常详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 是否可以撤销定责：已定责，并且费用未入账 */
function canRevoke(row: TmsExceptionRespVO) {
  return row.status === TmsExceptionStatusEnum.ADJUDICATED && !row.billed
}

/** 输入操作原因，取消或未填写时返回空 */
async function promptReason(content: string, title: string) {
  try {
    const { value } = await message.prompt(content, title)
    if (!value?.trim()) {
      message.warning('原因不能为空')
      return undefined
    }
    return value
  } catch {
    return undefined
  }
}

/** 关闭异常 */
async function handleClose(row: TmsExceptionRespVO) {
  const auditRemark = await promptReason(
    '关闭后不产生费用，也不能重新打开。请输入原因：',
    '关闭异常'
  )
  if (!auditRemark) {
    return
  }
  // 发起关闭
  await closeException({ id: row.id, auditRemark })
  message.success('关闭成功')
  // 刷新列表
  await handleRefresh()
}

/** 撤销定责 */
async function handleRevoke(row: TmsExceptionRespVO) {
  const reason = await promptReason(
    '撤销后作废本次定责生成的费用，并回到待处理。请输入原因：',
    '撤销定责'
  )
  if (!reason) {
    return
  }
  // 发起撤销
  await revokeException({ id: row.id, reason })
  message.success('撤销成功')
  // 刷新列表
  await handleRefresh()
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
      <ElFormItem label="异常单号" prop="no">
        <ElInput
          v-model="queryParams.no"
          class="!w-240px"
          clearable
          placeholder="请输入异常单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="订单号" prop="orderNo">
        <ElInput
          v-model="queryParams.orderNo"
          class="!w-240px"
          clearable
          placeholder="请输入订单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="派车单号" prop="tripNo">
        <ElInput
          v-model="queryParams.tripNo"
          class="!w-240px"
          clearable
          placeholder="请输入派车单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="异常类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          class="!w-240px"
          clearable
          placeholder="请选择异常类型"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_EXCEPTION_TYPE)"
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
        <ElButton v-hasPermi="['tms:exception:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          上报异常
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeStatus" @tab-change="handleTabChange">
      <ElTabPane label="全部" name="all" />
      <ElTabPane
        v-for="dict in getIntDictOptions(DICT_TYPE.TMS_EXCEPTION_STATUS)"
        :key="dict.value"
        :label="dict.label"
        :name="String(dict.value)"
      />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn label="异常单号" min-width="180">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
          <div class="text-12px text-gray-500">{{ formatDateTime(row.occurTime) }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="类型" prop="type" width="90">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_EXCEPTION_TYPE" :value="row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="订单 / 派车单" min-width="180">
        <template #default="{ row }">
          <div>{{ row.orderNo || '未定位到订单' }}</div>
          <div class="text-12px text-gray-500">{{ row.tripNo }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="上报人 / 描述" min-width="240">
        <template #default="{ row }">
          <div>
            {{ row.reporterName }}
            （{{ getDictLabel(DICT_TYPE.TMS_EXCEPTION_REPORT_SOURCE, row.reportSource) }}）
          </div>
          <ElText class="!text-12px" line-clamp="2" type="info">{{ row.description }}</ElText>
        </template>
      </ElTableColumn>
      <ElTableColumn label="责任方" min-width="150">
        <template #default="{ row }">
          <template v-if="row.liableType">
            <div>{{ getDictLabel(DICT_TYPE.TMS_EXCEPTION_LIABLE_TYPE, row.liableType) }}</div>
            <div class="text-12px text-gray-500">{{ row.liableName }}</div>
          </template>
          <span v-else class="text-gray-500">待定责</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_EXCEPTION_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="feeVisible" align="right" label="联动费用(元)" width="150">
        <template #default="{ row }">
          <div v-if="row.receivableAmount">应收 {{ formatFenToYuan(row.receivableAmount) }}</div>
          <div v-if="row.payableAmount">应付 {{ formatFenToYuan(row.payableAmount) }}</div>
          <span v-if="!row.receivableAmount && !row.payableAmount" class="text-gray-500">无</span>
          <div v-if="row.billed" class="text-12px text-gray-500">已入账</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="160">
        <template #default="{ row }">
          <ElButton
            v-if="row.status === TmsExceptionStatusEnum.PENDING"
            v-hasPermi="['tms:exception:adjudicate']"
            link
            type="primary"
            @click="handleAdjudicate(row.id)"
          >
            定责
          </ElButton>
          <ElButton
            v-if="row.status === TmsExceptionStatusEnum.PENDING"
            v-hasPermi="['tms:exception:close']"
            link
            type="danger"
            @click="handleClose(row)"
          >
            关闭
          </ElButton>
          <ElButton
            v-if="canRevoke(row)"
            v-hasPermi="['tms:exception:revoke']"
            link
            type="warning"
            @click="handleRevoke(row)"
          >
            撤销定责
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

  <!-- 上报异常 -->
  <ExceptionReportForm ref="reportFormRef" @success="handleRefresh" />
  <!-- 审核定责 -->
  <ExceptionAdjudicateForm ref="adjudicateFormRef" @success="handleRefresh" />
  <!-- 异常详情 -->
  <ExceptionDetail ref="detailRef" />
</template>
