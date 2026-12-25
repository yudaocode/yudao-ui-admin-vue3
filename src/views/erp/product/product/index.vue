<!-- 产品列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpProductCategoryRespVO } from '@/api/erp/product/category'
import type {
  ErpImportRespVO,
  ErpProductPageReqVO,
  ErpProductRespVO
} from '@/api/erp/product/product'

import { getSimpleProductCategoryList } from '@/api/erp/product/category'
import {
  deleteProduct,
  exportProduct,
  getProductPage,
  importProduct,
  importProductTemplate
} from '@/api/erp/product/product'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'
import { yuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { buildStatusOptions } from '@/utils/format'
import { handleTree } from '@/utils/tree'
import { ErpProductCategorySelect } from '@/views/erp/product/category/components'

import ProductForm from './modules/form.vue'

defineOptions({ name: 'ErpProduct' })

const message = useMessage()

const loading = ref(true)
const list = ref<ErpProductRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpProductPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  categoryId: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const categoryList = ref<ErpProductCategoryRespVO[]>([])
const formRef = ref<InstanceType<typeof ProductForm>>()
const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProductPage(queryParams)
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

/** 新增或编辑产品 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除产品 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteProduct(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导入产品 */
function handleImport() {
  importFormRef.value?.open()
}

/** 拼接导入结果，失败原因最多展示 10 条 */
function formatImportResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10)
}

/** 导出产品 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportProduct(queryParams)
    download.excel(data, '产品.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await handleQuery()
  // 加载产品分类
  const categoryData = await getSimpleProductCategoryList()
  categoryList.value = handleTree(
    buildStatusOptions(categoryData).filter((item) => !item.disabled),
    'id',
    'parentId'
  )
})
</script>

<template>
  <DocAlert title="【产品】产品信息、分类、单位" url="https://doc.iocoder.cn/erp/product/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="分类" prop="categoryId">
        <ErpProductCategorySelect
          v-model="queryParams.categoryId"
          check-strictly
          default-expand-all
          placeholder="请输入分类"
          class="!w-240px"
          :options="categoryList"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['erp:product:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton type="warning" plain @click="handleImport" v-hasPermi="['erp:product:create']">
          <Icon icon="ep:upload" class="mr-5px" /> 导入
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:product:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="条码" align="center" prop="barCode" />
      <ElTableColumn label="名称" align="center" prop="name" />
      <ElTableColumn label="规格" align="center" prop="standard" />
      <ElTableColumn label="分类" align="center" prop="categoryName" />
      <ElTableColumn label="单位" align="center" prop="unitName" />
      <ElTableColumn
        label="采购价格"
        align="center"
        prop="purchasePrice"
        :formatter="yuanFormatter"
      />
      <ElTableColumn label="销售价格" align="center" prop="salePrice" :formatter="yuanFormatter" />
      <ElTableColumn label="最低价格" align="center" prop="minPrice" :formatter="yuanFormatter" />
      <ElTableColumn label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="110">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:product:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['erp:product:delete']"
          >
            删除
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
  <ProductForm ref="formRef" @success="handleRefresh" />

  <!-- 导入弹窗 -->
  <ExcelImportForm
    ref="importFormRef"
    title="产品导入"
    :import-api="importProduct"
    :template-api="importProductTemplate"
    template-file-name="产品导入模板.xls"
    update-support-text="是否更新已经存在的产品数据"
    :format-result="formatImportResult"
    @success="handleRefresh"
  />
</template>
