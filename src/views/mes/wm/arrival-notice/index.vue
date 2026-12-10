<!-- 到货通知单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmArrivalNoticePageReqVO,
  MesWmArrivalNoticeRespVO
} from '@/api/mes/wm/arrival-notice'

import {
  deleteArrivalNotice,
  exportArrivalNotice,
  getArrivalNoticePage
} from '@/api/mes/wm/arrival-notice'
import { DICT_TYPE } from '@/utils/dict'
import download from '@/utils/download'
import { dateFormatter2 } from '@/utils/formatTime'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import { MesWmArrivalNoticeStatusEnum } from '@/views/mes/utils/constants'

import ArrivalNoticeForm from './modules/form.vue'

defineOptions({ name: 'MesWmArrivalNotice' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmArrivalNoticeRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmArrivalNoticePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  purchaseOrderCode: undefined,
  vendorId: undefined,
  arrivalDate: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof ArrivalNoticeForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getArrivalNoticePage(queryParams)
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

/** 新增、编辑或查看到货通知单 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除到货通知单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteArrivalNotice(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出到货通知单 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportArrivalNotice(queryParams)
    download.excel(data, '到货通知单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【仓库】到货通知、采购入库、采购退货"
    url="https://doc.iocoder.cn/mes/wm/purchase-in/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="通知单编号" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入通知单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="通知单名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入通知单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="采购订单编号" prop="purchaseOrderCode">
        <el-input
          v-model="queryParams.purchaseOrderCode"
          placeholder="请输入采购订单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="供应商" prop="vendorId">
        <MdVendorSelect v-model="queryParams.vendorId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="到货日期" prop="arrivalDate">
        <el-date-picker
          v-model="queryParams.arrivalDate"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-arrival-notice:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-arrival-notice:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="通知单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="通知单名称" align="center" prop="name" min-width="150" />
      <el-table-column
        label="采购订单编号"
        align="center"
        prop="purchaseOrderCode"
        min-width="140"
      />
      <el-table-column label="供应商名称" align="center" prop="vendorName" min-width="120" />
      <el-table-column label="联系人" align="center" prop="contactName" min-width="100" />
      <el-table-column label="联系方式" align="center" prop="contactTelephone" min-width="120" />
      <el-table-column
        label="到货日期"
        align="center"
        prop="arrivalDate"
        :formatter="dateFormatter2"
        width="180px"
      />
      <el-table-column label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_ARRIVAL_NOTICE_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="160" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-arrival-notice:update']"
            v-if="scope.row.status === MesWmArrivalNoticeStatusEnum.PREPARE"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-arrival-notice:delete']"
            v-if="scope.row.status === MesWmArrivalNoticeStatusEnum.PREPARE"
          >
            删除
          </el-button>
          <el-button
            link
            type="warning"
            v-if="scope.row.status === MesWmArrivalNoticeStatusEnum.PENDING_QC"
            @click="message.alert('请前往【质量管理 - 待检任务】中进行来料检验操作')"
          >
            执行质检
          </el-button>
          <el-button
            link
            type="success"
            v-if="scope.row.status === MesWmArrivalNoticeStatusEnum.PENDING_RECEIPT"
            @click="message.alert('请前往【仓库管理 - 采购入库】中进行入库操作')"
          >
            执行入库
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ArrivalNoticeForm ref="formRef" @success="handleRefresh" />
</template>
