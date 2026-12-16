<!-- 供应商列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ErpImportRespVO,
  ErpSupplierPageReqVO,
  ErpSupplierRespVO
} from '@/api/erp/purchase/supplier'

import {
  deleteSupplier,
  exportSupplier,
  getSupplierPage,
  importSupplier,
  importSupplierTemplate
} from '@/api/erp/purchase/supplier'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'
import { DICT_TYPE } from '@/utils/constants'
import download from '@/utils/download'

import SupplierForm from './modules/form.vue'

defineOptions({ name: 'ErpSupplier' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<ErpSupplierRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpSupplierPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  mobile: undefined,
  telephone: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof SupplierForm>>()
const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSupplierPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑供应商 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除供应商 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteSupplier(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导入供应商 */
function handleImport() {
  importFormRef.value?.open()
}

/** 拼接导入结果，失败原因最多展示 10 条 */
function formatImportResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10)
}

/** 导出供应商 */
async function handleExport() {
  try {
    await message.exportConfirm()
    exportLoading.value = true
    // 发起导出
    const data = await exportSupplier(queryParams)
    download.excel(data, 'ERP 供应商.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="【采购】采购订单、入库、退货" url="https://doc.iocoder.cn/erp/purchase/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="手机号码" prop="mobile">
        <el-input
          v-model="queryParams.mobile"
          placeholder="请输入手机号码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="联系电话" prop="telephone">
        <el-input
          v-model="queryParams.telephone"
          placeholder="请输入联系电话"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button type="primary" plain @click="handleForm()" v-hasPermi="['erp:supplier:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button type="warning" plain @click="handleImport" v-hasPermi="['erp:supplier:create']">
          <Icon icon="ep:upload" class="mr-5px" /> 导入
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:supplier:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="名称" align="center" prop="name" />
      <el-table-column label="联系人" align="center" prop="contact" />
      <el-table-column label="手机号码" align="center" prop="mobile" />
      <el-table-column label="联系电话" align="center" prop="telephone" />
      <el-table-column label="电子邮箱" align="center" prop="email" />
      <el-table-column label="备注" align="center" prop="remark" />
      <el-table-column label="排序" align="center" prop="sort" />
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:supplier:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['erp:supplier:delete']"
          >
            删除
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
  <SupplierForm ref="formRef" @success="handleRefresh" />
  <!-- 导入弹窗 -->
  <ExcelImportForm
    ref="importFormRef"
    title="供应商导入"
    :import-api="importSupplier"
    :template-api="importSupplierTemplate"
    template-file-name="供应商导入模板.xls"
    update-support-text="是否更新已经存在的供应商数据"
    :format-result="formatImportResult"
    @success="handleRefresh"
  />
</template>
