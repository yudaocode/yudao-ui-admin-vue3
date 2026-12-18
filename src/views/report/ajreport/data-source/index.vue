<!-- 数据源列表页 -->
<script lang="ts" setup>
import type { AjDataSourcePageReqVO, AjDataSourceRespVO } from '@/api/report/ajreport/data-source'
import type { FormInstance } from 'element-plus'

import {
  deleteDataSource,
  deleteDataSourceList,
  getDataSourcePage
} from '@/api/report/ajreport/data-source'
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'

import DataSourceForm from './modules/form.vue'

defineOptions({ name: 'ReportAjDataSource' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<AjDataSourceRespVO[]>([])
const queryParams = reactive<AjDataSourcePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDataSourcePage(queryParams)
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

const formRef = ref<InstanceType<typeof DataSourceForm>>()
/** 新增或编辑数据源 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除数据源 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteDataSource(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

const checkedIds = ref<number[]>([])
/** 记录勾选的数据源编号 */
function handleRowCheckboxChange(rows: AjDataSourceRespVO[]) {
  checkedIds.value = rows.map((row) => row.id!)
}

/** 批量删除数据源 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
    // 发起批量删除
    await deleteDataSourceList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="84px"
    >
      <el-form-item label="数据源编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入数据源编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="数据源名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入数据源名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="数据源类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择数据源类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE)"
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
          v-hasPermi="['report:aj:data-source:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['report:aj:data-source:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column label="ID" align="center" prop="id" width="80" />
      <el-table-column label="数据源编码" align="center" prop="code" min-width="140" />
      <el-table-column label="数据源名称" align="center" prop="name" min-width="140" />
      <el-table-column label="数据源描述" align="center" prop="description" min-width="160" />
      <el-table-column label="数据源类型" align="center" prop="type" min-width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="150">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['report:aj:data-source:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['report:aj:data-source:delete']"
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

  <!-- 表单弹窗：添加/修改 -->
  <DataSourceForm ref="formRef" @success="handleRefresh" />
</template>
