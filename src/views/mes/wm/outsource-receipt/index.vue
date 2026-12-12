<!-- 外协入库单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmOutsourceReceiptPageReqVO,
  MesWmOutsourceReceiptRespVO
} from '@/api/mes/wm/outsource-receipt'

import {
  cancelOutsourceReceipt,
  deleteOutsourceReceipt,
  exportOutsourceReceipt,
  getOutsourceReceiptPage
} from '@/api/mes/wm/outsource-receipt'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateFormatter2 } from '@/utils/date'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import { MesWmOutsourceReceiptStatusEnum } from '@/views/mes/utils/constants'

import OutsourceReceiptForm from './modules/form.vue'

defineOptions({ name: 'MesWmOutsourceReceipt' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmOutsourceReceiptRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmOutsourceReceiptPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  vendorId: undefined,
  status: undefined,
  workOrderCode: undefined,
  receiptDate: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OutsourceReceiptForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOutsourceReceiptPage(queryParams)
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

/** 新增、编辑或查看外协入库单 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消外协入库单 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该外协入库单？取消后不可恢复。')
    await cancelOutsourceReceipt(id)
    message.success('取消成功')
    await handleRefresh()
  } catch {}
}

/** 删除外协入库单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteOutsourceReceipt(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出外协入库单 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportOutsourceReceipt(queryParams)
    download.excel(data, '外协入库单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【仓库】外协发料、外协入库" url="https://doc.iocoder.cn/mes/wm/outsource/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="入库单编号" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入入库单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="入库单名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入入库单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="外协工单号" prop="workOrderCode">
        <el-input
          v-model="queryParams.workOrderCode"
          placeholder="请输入外协工单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="供应商" prop="vendorId">
        <MdVendorSelect v-model="queryParams.vendorId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_OUTSOURCE_RECEIPT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="入库日期" prop="receiptDate">
        <el-date-picker
          v-model="queryParams.receiptDate"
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
          v-hasPermi="['mes:wm-outsource-receipt:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-outsource-receipt:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="入库单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="入库单名称" align="center" prop="name" min-width="150" />
      <el-table-column label="外协工单号" align="center" prop="workOrderCode" min-width="140" />
      <el-table-column label="供应商名称" align="center" prop="vendorName" min-width="120" />
      <el-table-column
        label="入库日期"
        align="center"
        prop="receiptDate"
        :formatter="dateFormatter2"
        width="180px"
      />
      <el-table-column label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_OUTSOURCE_RECEIPT_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、提交、删除 -->
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-outsource-receipt:update']"
            v-if="scope.row.status === MesWmOutsourceReceiptStatusEnum.PREPARE"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-outsource-receipt:delete']"
            v-if="scope.row.status === MesWmOutsourceReceiptStatusEnum.PREPARE"
          >
            删除
          </el-button>
          <!-- 待上架：执行上架、取消 -->
          <el-button
            link
            type="success"
            @click="handleForm('stock', scope.row.id)"
            v-hasPermi="['mes:wm-outsource-receipt:update']"
            v-if="scope.row.status === MesWmOutsourceReceiptStatusEnum.APPROVING"
          >
            执行上架
          </el-button>
          <!-- 待执行入库：完成入库、取消 -->
          <el-button
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm-outsource-receipt:finish']"
            v-if="scope.row.status === MesWmOutsourceReceiptStatusEnum.APPROVED"
          >
            完成入库
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm-outsource-receipt:update']"
            v-if="
              [
                MesWmOutsourceReceiptStatusEnum.APPROVING,
                MesWmOutsourceReceiptStatusEnum.APPROVED
              ].includes(scope.row.status)
            "
          >
            取消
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
  <OutsourceReceiptForm ref="formRef" @success="handleRefresh" />
</template>
