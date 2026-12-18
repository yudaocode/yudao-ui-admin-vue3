<!-- 数据集列表页 -->
<script lang="ts" setup>
import type { FormInstance, UploadRequestOptions } from 'element-plus'
import type { AjDataSetPageReqVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'

import { checkPermi } from '@/utils/permission'
import download from '@/utils/download'
import {
  deleteDataSet,
  deleteDataSetList,
  exportDataSet,
  getDataSetPage,
  importDataSet
} from '@/api/report/ajreport/data-set'
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'

import { DataSourceSelect } from '../data-source/components'
import DataSetForm from './modules/form.vue'
import DataSetPreview from './modules/preview.vue'
import DataSetCopyForm from './modules/copy-form.vue'

defineOptions({ name: 'ReportAjDataSet' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<AjDataSetRespVO[]>([])
const queryParams = reactive<AjDataSetPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  sourceCode: undefined,
  type: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDataSetPage(queryParams)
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

const formRef = ref<InstanceType<typeof DataSetForm>>()
/** 新增或编辑数据集：新增时指定数据集类型（sql、http） */
function handleForm(id?: number, dataSetType?: string) {
  formRef.value?.open(id, dataSetType)
}

/** 数据预览、复制操作 */
const previewRef = ref<InstanceType<typeof DataSetPreview>>()
const copyFormRef = ref<InstanceType<typeof DataSetCopyForm>>()

/** 更多操作 */
function handleCommand(command: string, row: AjDataSetRespVO) {
  switch (command) {
    case 'preview':
      previewRef.value?.open(row)
      break
    case 'copy':
      copyFormRef.value?.open(row)
      break
    case 'delete':
      handleDelete(row.id!)
      break
  }
}

/** 删除数据集 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteDataSet(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

const checkedIds = ref<number[]>([])
/** 记录勾选的数据集编号 */
function handleRowCheckboxChange(rows: AjDataSetRespVO[]) {
  checkedIds.value = rows.map((row) => row.id!)
}

/** 批量删除数据集 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
    // 发起批量删除
    await deleteDataSetList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

const importLoading = ref(false)
/** 导入数据集定义：编码已存在的跳过，其余在同一事务里新建，任一条不合法时全部不导入 */
async function handleImport(options: UploadRequestOptions) {
  importLoading.value = true
  try {
    const { data } = await importDataSet(options.file)
    const tips = [`新建 ${data.createCodes.length} 个`]
    if (data.existCodes.length) {
      tips.push(`编码已存在、跳过 ${data.existCodes.length} 个：${data.existCodes.join('、')}`)
    }
    message.success('导入完成：' + tips.join('；'))
    await handleRefresh()
  } finally {
    importLoading.value = false
  }
}

const exportLoading = ref(false)
/** 导出所选数据集的定义（含参数、转换） */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportDataSet(checkedIds.value)
    download.json(data, 'dataset.json')
  } finally {
    exportLoading.value = false
  }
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
      <el-form-item label="数据集编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入数据集编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="数据集名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入数据集名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="数据源" prop="sourceCode">
        <DataSourceSelect v-model="queryParams.sourceCode" clearable class="!w-240px" />
      </el-form-item>
      <el-form-item label="数据集类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择数据集类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-dropdown
          class="mr-12px"
          @command="(dataSetType) => handleForm(undefined, dataSetType)"
          v-hasPermi="['report:aj:data-set:create']"
        >
          <el-button type="primary" plain>
            <Icon icon="ep:plus" class="mr-5px" /> 新增 <Icon icon="ep:arrow-down" class="ml-5px" />
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="dict in getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TYPE)"
                :key="dict.value"
                :command="dict.value"
              >
                {{ dict.label }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['report:aj:data-set:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
        <!-- 导入、导出数据集定义：JSON 格式同大屏 ZIP 里的 dataset.json，可在租户、环境之间迁移 -->
        <el-upload
          v-hasPermi="['report:aj:data-set:create']"
          class="mx-12px inline-block"
          accept=".json"
          :show-file-list="false"
          :http-request="handleImport"
        >
          <el-button type="warning" plain :loading="importLoading">
            <Icon icon="ep:upload" class="mr-5px" /> 导入
          </el-button>
        </el-upload>
        <el-button
          type="success"
          plain
          :disabled="checkedIds.length === 0"
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['report:aj:data-set:query']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column label="ID" align="center" prop="id" width="80" />
      <el-table-column label="数据集编码" align="center" prop="code" min-width="140" />
      <el-table-column label="数据集名称" align="center" prop="name" min-width="140" />
      <el-table-column label="描述" align="center" prop="description" min-width="160" />
      <el-table-column label="数据源编码" align="center" prop="sourceCode" min-width="140" />
      <el-table-column label="数据集类型" align="center" prop="type" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.REPORT_AJ_DATA_SET_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['report:aj:data-set:update']"
          >
            编辑
          </el-button>
          <el-dropdown
            @command="(command) => handleCommand(command, scope.row)"
            v-hasPermi="[
              'report:aj:data-set:query',
              'report:aj:data-set:copy',
              'report:aj:data-set:delete'
            ]"
          >
            <el-button type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="preview" v-if="checkPermi(['report:aj:data-set:query'])">
                  数据预览
                </el-dropdown-item>
                <el-dropdown-item command="copy" v-if="checkPermi(['report:aj:data-set:copy'])">
                  复制
                </el-dropdown-item>
                <el-dropdown-item command="delete" v-if="checkPermi(['report:aj:data-set:delete'])">
                  删除
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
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
  <DataSetForm ref="formRef" @success="handleRefresh" />
  <!-- 数据预览弹窗 -->
  <DataSetPreview ref="previewRef" />
  <!-- 复制弹窗 -->
  <DataSetCopyForm ref="copyFormRef" @success="handleRefresh" />
</template>
