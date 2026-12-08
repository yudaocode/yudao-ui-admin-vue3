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
            v-for="dict in getStrDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-dropdown
          class="mr-12px"
          @command="(dataSetType) => openForm('create', undefined, dataSetType)"
          v-hasPermi="['report:aj:data-set:create']"
        >
          <el-button type="primary" plain>
            <Icon icon="ep:plus" class="mr-5px" /> 新增 <Icon icon="ep:arrow-down" class="ml-5px" />
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="dict in getStrDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TYPE)"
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
          <dict-tag :type="DICT_TYPE.REPORT_AJ_DATA_SET_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <DataSetForm ref="formRef" @success="getList" />
  <!-- 数据预览弹窗 -->
  <DataSetPreview ref="previewRef" />
  <!-- 复制弹窗 -->
  <DataSetCopyForm ref="copyFormRef" @success="getList" />
</template>
<script lang="ts" setup>
import type { UploadRequestOptions } from 'element-plus'
import { checkPermi } from '@/utils/permission'
import download from '@/utils/download'
import type { AjDataSetPageReqVO, AjDataSetRespVO } from '@/api/report/ajreport/dataset'
import {
  deleteDataSet,
  deleteDataSetList,
  exportDataSet,
  getDataSetPage,
  importDataSet
} from '@/api/report/ajreport/dataset'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'
import { DataSourceSelect } from '../datasource/components'
import DataSetForm from './modules/form.vue'
import DataSetPreview from './modules/preview.vue'
import DataSetCopyForm from './modules/copy-form.vue'

defineOptions({ name: 'ReportAjDataSet' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<AjDataSetRespVO[]>([]) // 列表的数据
const queryParams = reactive<AjDataSetPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  sourceCode: undefined,
  type: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询数据集列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getDataSetPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 添加/修改操作：新增时指定数据集类型（sql、http） */
const formRef = ref()
const openForm = (type: string, id?: number, dataSetType?: string) => {
  formRef.value.open(type, id, dataSetType)
}

/** 数据预览、复制操作 */
const previewRef = ref()
const copyFormRef = ref()

/** 更多操作 */
const handleCommand = (command: string, row: AjDataSetRespVO) => {
  switch (command) {
    case 'preview':
      previewRef.value.open(row)
      break
    case 'copy':
      copyFormRef.value.open(row)
      break
    case 'delete':
      handleDelete(row.id!)
      break
  }
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await deleteDataSet(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 批量删除按钮操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows: AjDataSetRespVO[]) => {
  checkedIds.value = rows.map((row) => row.id!)
}

const handleDeleteBatch = async () => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起批量删除
    await deleteDataSetList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 导出所选数据集的定义（含参数、转换） */
const exportLoading = ref(false)
const handleExport = async () => {
  exportLoading.value = true
  try {
    const data = await exportDataSet(checkedIds.value)
    download.json(data, 'dataset.json')
  } finally {
    exportLoading.value = false
  }
}

/** 导入数据集定义：编码已存在的跳过，其余在同一事务里新建，任一条不合法时全部不导入 */
const importLoading = ref(false)
const handleImport = async (options: UploadRequestOptions) => {
  importLoading.value = true
  try {
    const { data } = await importDataSet(options.file)
    const tips = [`新建 ${data.createCodes.length} 个`]
    if (data.existCodes.length) {
      tips.push(`编码已存在、跳过 ${data.existCodes.length} 个：${data.existCodes.join('、')}`)
    }
    message.success('导入完成：' + tips.join('；'))
    await getList()
  } finally {
    importLoading.value = false
  }
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
