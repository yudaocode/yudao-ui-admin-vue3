<!-- 发货通知列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmSalesNoticePageReqVO, MesWmSalesNoticeRespVO } from '@/api/mes/wm/sales-notice'

import { deleteSalesNotice, exportSalesNotice, getSalesNoticePage } from '@/api/mes/wm/sales-notice'
import { DICT_TYPE, MesWmSalesNoticeStatusEnum } from '@/utils/constants'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'
import { MdClientSelect } from '@/views/mes/md/client/components'

import SalesNoticeForm from './modules/form.vue'

defineOptions({ name: 'MesWmSalesNotice' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmSalesNoticeRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmSalesNoticePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  salesOrderCode: undefined,
  clientId: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof SalesNoticeForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSalesNoticePage(queryParams)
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

/** 新增或编辑发货通知 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除发货通知 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteSalesNotice(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出发货通知 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportSalesNotice(queryParams)
    download.excel(data, '发货通知单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【仓库】发货通知、销售出库、销售退货"
    url="https://doc.iocoder.cn/mes/wm/sales-out/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="通知单编号" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入通知单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="通知单名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入通知单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="销售订单编号" prop="salesOrderCode">
        <ElInput
          v-model="queryParams.salesOrderCode"
          placeholder="请输入销售订单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="客户" prop="clientId">
        <MdClientSelect v-model="queryParams.clientId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-sales-notice:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-sales-notice:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="通知单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="通知单名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="销售订单编号" align="center" prop="salesOrderCode" min-width="140" />
      <ElTableColumn label="客户名称" align="center" prop="clientName" min-width="120" />
      <ElTableColumn
        label="发货日期"
        align="center"
        prop="salesDate"
        :formatter="dateColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="收货人" align="center" prop="recipientName" min-width="100" />
      <ElTableColumn label="联系方式" align="center" prop="recipientTelephone" min-width="120" />
      <ElTableColumn label="收货地址" align="center" prop="recipientAddress" min-width="200" />
      <ElTableColumn label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_SALES_NOTICE_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="200" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-sales-notice:update']"
            v-if="scope.row.status === MesWmSalesNoticeStatusEnum.PREPARE"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-sales-notice:delete']"
            v-if="scope.row.status === MesWmSalesNoticeStatusEnum.PREPARE"
          >
            删除
          </ElButton>
          <!-- 待出库：执行出库 -->
          <ElButton
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm-product-sales:create']"
            v-if="scope.row.status === MesWmSalesNoticeStatusEnum.APPROVED"
          >
            执行出库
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
  <SalesNoticeForm ref="formRef" @success="handleRefresh" />
</template>
