<!-- 质检指标列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesQcIndicatorPageReqVO, MesQcIndicatorRespVO } from '@/api/mes/qc/indicator'

import { deleteIndicator, exportIndicator, getIndicatorPage } from '@/api/mes/qc/indicator'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import IndicatorForm from './modules/form.vue'

defineOptions({ name: 'MesQcIndicator' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesQcIndicatorRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesQcIndicatorPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined,
  resultType: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof IndicatorForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getIndicatorPage(queryParams)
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

/** 新增或编辑质检指标 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除质检指标 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteIndicator(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出质检指标 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportIndicator(queryParams)
    download.excel(data, '质检指标.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【质量】检测项设置、常见缺陷" url="https://doc.iocoder.cn/mes/qc/base/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="检测项编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入检测项编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="检测项名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入检测项名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="检测项类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择检测项类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_INDICATOR_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="结果值类型" prop="resultType">
        <el-select
          v-model="queryParams.resultType"
          placeholder="请选择结果值类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_QC_RESULT_TYPE)"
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
          v-hasPermi="['mes:qc-indicator:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:qc-indicator:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="检测项编码" align="center" prop="code" width="120" />
      <el-table-column label="检测项名称" align="center" prop="name" min-width="150" />
      <el-table-column label="检测项类型" align="center" prop="type" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_INDICATOR_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="检测工具" align="center" prop="tool" width="120" />
      <el-table-column label="结果值类型" align="center" prop="resultType" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_QC_RESULT_TYPE" :value="scope.row.resultType" />
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="150" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="130">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mes:qc-indicator:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:qc-indicator:delete']"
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
  <IndicatorForm ref="formRef" @success="handleRefresh" />
</template>
