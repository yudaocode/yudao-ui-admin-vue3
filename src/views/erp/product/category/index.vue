<!-- 产品分类树表页 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type {
  ErpImportRespVO,
  ErpProductCategoryListReqVO,
  ErpProductCategoryRespVO
} from '@/api/erp/product/category'

import {
  deleteProductCategory,
  exportProductCategory,
  getProductCategoryList,
  importProductCategory,
  importProductCategoryTemplate
} from '@/api/erp/product/category'
import { ExcelImportForm, formatExcelImportSummary } from '@/components/excel-import-form'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { eachTree, handleTree } from '@/utils/tree'

import ProductCategoryForm from './modules/form.vue'

defineOptions({ name: 'ErpProductCategory' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<ErpProductCategoryRespVO[]>([])
const queryParams = reactive<ErpProductCategoryListReqVO>({
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const tableRef = ref<TableInstance>()
const isExpandAll = ref(true) // 是否展开，默认全部展开
const formRef = ref<InstanceType<typeof ProductCategoryForm>>()
const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProductCategoryList(queryParams)
    list.value = handleTree(data, 'id', 'parentId')
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑产品分类 */
function handleForm(id?: number, parentId?: number) {
  return formRef.value?.open(id, parentId)
}

/** 删除产品分类 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteProductCategory(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导入产品分类 */
function handleImport() {
  importFormRef.value?.open()
}

/** 拼接导入结果，失败原因最多展示 10 条 */
function formatImportResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10)
}

/** 导出产品分类 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportProductCategory(queryParams)
    download.excel(data, '产品分类.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 展开或折叠全部产品分类 */
function handleToggleExpandAll() {
  isExpandAll.value = !isExpandAll.value
  // 逐个切换父分类，不重建表格
  eachTree(list.value, (row) => {
    if (!row.children?.length) {
      return
    }
    tableRef.value?.toggleRowExpansion(row, isExpandAll.value)
  })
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
      <el-form-item label="分类名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入分类名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="开启状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择开启状态"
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
          v-hasPermi="['erp:product-category:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="warning"
          plain
          @click="handleImport"
          v-hasPermi="['erp:product-category:create']"
        >
          <Icon icon="ep:upload" class="mr-5px" /> 导入
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:product-category:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
        <el-button type="danger" plain @click="handleToggleExpandAll">
          <Icon icon="ep:sort" class="mr-5px" /> 展开/折叠
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      ref="tableRef"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      row-key="id"
      :default-expand-all="isExpandAll"
    >
      <el-table-column label="编码" align="center" prop="code" />
      <el-table-column label="名称" align="center" prop="name" />
      <el-table-column label="排序" align="center" prop="sort" />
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
            @click="handleForm(undefined, scope.row.id)"
            v-hasPermi="['erp:product-category:create']"
          >
            新增下级
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:product-category:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['erp:product-category:delete']"
            :disabled="!!scope.row.children?.length"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ProductCategoryForm ref="formRef" @success="handleRefresh" />

  <!-- 导入弹窗 -->
  <ExcelImportForm
    ref="importFormRef"
    title="产品分类导入"
    :import-api="importProductCategory"
    :template-api="importProductCategoryTemplate"
    template-file-name="产品分类导入模板.xls"
    update-support-text="是否更新已经存在的产品分类数据"
    :format-result="formatImportResult"
    @success="handleRefresh"
  />
</template>
