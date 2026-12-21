<!-- 杂项入库列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmMiscReceiptPageReqVO, MesWmMiscReceiptRespVO } from '@/api/mes/wm/misc-receipt'

import {
  cancelMiscReceipt,
  deleteMiscReceipt,
  exportMiscReceipt,
  getMiscReceiptPage
} from '@/api/mes/wm/misc-receipt'
import { DICT_TYPE, MesWmMiscReceiptStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'

import MiscReceiptForm from './modules/form.vue'

defineOptions({ name: 'MesWmMiscReceipt' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmMiscReceiptRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmMiscReceiptPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined,
  sourceDocType: undefined,
  sourceDocCode: undefined,
  status: undefined,
  receiptDate: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof MiscReceiptForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMiscReceiptPage(queryParams)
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

/** 新增或编辑杂项入库 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消杂项入库 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该杂项入库单吗？')
  } catch {
    return
  }
  await cancelMiscReceipt(id)
  message.success('取消成功')
  await handleRefresh()
}

/** 删除杂项入库 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteMiscReceipt(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出杂项入库 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportMiscReceipt(queryParams)
    download.excel(data, '杂项入库单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【仓库】其他入库、其他出库" url="https://doc.iocoder.cn/mes/wm/misc/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="入库单编号" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入入库单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="入库单名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入入库单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="杂项类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择杂项类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_MISC_RECEIPT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="来源单据类型" prop="sourceDocType">
        <ElInput
          v-model="queryParams.sourceDocType"
          placeholder="请输入来源单据类型"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="来源单据编号" prop="sourceDocCode">
        <ElInput
          v-model="queryParams.sourceDocCode"
          placeholder="请输入来源单据编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="入库日期" prop="receiptDate">
        <ElDatePicker
          v-model="queryParams.receiptDate"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="单据状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_MISC_RECEIPT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm:misc-receipt:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm:misc-receipt:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="入库单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="入库单名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="杂项类型" align="center" prop="type" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_MISC_RECEIPT_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="来源单据类型" align="center" prop="sourceDocType" min-width="120" />
      <ElTableColumn label="来源单据编号" align="center" prop="sourceDocCode" min-width="150" />
      <ElTableColumn
        label="入库日期"
        align="center"
        prop="receiptDate"
        :formatter="dateColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_MISC_RECEIPT_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm:misc-receipt:update']"
            v-if="scope.row.status === MesWmMiscReceiptStatusEnum.PREPARE"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm:misc-receipt:delete']"
            v-if="scope.row.status === MesWmMiscReceiptStatusEnum.PREPARE"
          >
            删除
          </ElButton>
          <!-- 已审批：执行入库、取消 -->
          <ElButton
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm:misc-receipt:finish']"
            v-if="scope.row.status === MesWmMiscReceiptStatusEnum.APPROVED"
          >
            执行入库
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm:misc-receipt:cancel']"
            v-if="scope.row.status === MesWmMiscReceiptStatusEnum.APPROVED"
          >
            取消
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
  <MiscReceiptForm ref="formRef" @success="handleRefresh" />
</template>
