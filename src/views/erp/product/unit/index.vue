<!-- 产品单位列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ErpImportRespVO,
  ErpProductUnitPageReqVO,
  ErpProductUnitRespVO
} from '@/api/erp/product/unit'

import {
  deleteProductUnit,
  exportProductUnit,
  getProductUnitPage,
  importProductUnit,
  importProductUnitTemplate
} from '@/api/erp/product/unit'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import ProductUnitForm from './modules/form.vue'

defineOptions({ name: 'ErpProductUnit' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<ErpProductUnitRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpProductUnitPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof ProductUnitForm>>()
const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProductUnitPage(queryParams)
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

/** 新增或编辑产品单位 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除产品单位 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteProductUnit(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导入产品单位 */
function handleImport() {
  importFormRef.value?.open()
}

/** 拼接导入结果，失败原因最多展示 10 条 */
function formatImportResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10)
}

/** 导出产品单位 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportProductUnit(queryParams)
    download.excel(data, '产品单位.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="【产品】产品信息、分类、单位" url="https://doc.iocoder.cn/erp/product/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="单位名字" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入单位名字"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="单位状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择单位状态"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['erp:product-unit:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="warning"
          plain
          @click="handleImport"
          v-hasPermi="['erp:product-unit:create']"
        >
          <Icon icon="ep:upload" class="mr-5px" /> 导入
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:product-unit:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="名字" align="center" prop="name" />
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:product-unit:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['erp:product-unit:delete']"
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
  <ProductUnitForm ref="formRef" @success="handleRefresh" />

  <!-- 导入弹窗 -->
  <ExcelImportForm
    ref="importFormRef"
    title="产品单位导入"
    :import-api="importProductUnit"
    :template-api="importProductUnitTemplate"
    template-file-name="产品单位导入模板.xls"
    update-support-text="是否更新已经存在的产品单位数据"
    :format-result="formatImportResult"
    @success="handleRefresh"
  />
</template>
