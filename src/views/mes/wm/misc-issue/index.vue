<!-- 杂项出库列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmMiscIssuePageReqVO, MesWmMiscIssueRespVO } from '@/api/mes/wm/misc-issue'

import {
  cancelMiscIssue,
  deleteMiscIssue,
  exportMiscIssue,
  getMiscIssuePage
} from '@/api/mes/wm/misc-issue'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateFormatter2 } from '@/utils/date'
import { MesWmMiscIssueStatusEnum } from '@/views/mes/utils/constants'

import MiscIssueForm from './modules/form.vue'

defineOptions({ name: 'MesWmMiscIssue' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmMiscIssueRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmMiscIssuePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined,
  sourceDocType: undefined,
  sourceDocCode: undefined,
  issueDate: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof MiscIssueForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMiscIssuePage(queryParams)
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

/** 新增或编辑杂项出库 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消杂项出库 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该杂项出库单？取消后不可恢复。')
    await cancelMiscIssue(id)
    message.success('取消成功')
    await handleRefresh()
  } catch {}
}

/** 删除杂项出库 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteMiscIssue(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出杂项出库 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportMiscIssue(queryParams)
    download.excel(data, '杂项出库单.xls')
  } catch {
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
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="出库单编号" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入出库单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="出库单名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入出库单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="业务类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择业务类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_MISC_ISSUE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="来源单据类型" prop="sourceDocType">
        <el-input
          v-model="queryParams.sourceDocType"
          placeholder="请输入来源单据类型"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="来源单据编号" prop="sourceDocCode">
        <el-input
          v-model="queryParams.sourceDocCode"
          placeholder="请输入来源单据编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="出库日期" prop="issueDate">
        <el-date-picker
          v-model="queryParams.issueDate"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="单据状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_MISC_ISSUE_STATUS)"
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
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-misc-issue:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-misc-issue:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="出库单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="出库单名称" align="center" prop="name" min-width="150" />
      <el-table-column label="业务类型" align="center" prop="type" min-width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_MISC_ISSUE_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="来源单据类型" align="center" prop="sourceDocType" min-width="120" />
      <el-table-column label="来源单据编号" align="center" prop="sourceDocCode" min-width="150" />
      <el-table-column
        label="出库日期"
        align="center"
        prop="issueDate"
        :formatter="dateFormatter2"
        width="180px"
      />
      <el-table-column label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_MISC_ISSUE_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、提交、删除 -->
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-misc-issue:update']"
            v-if="scope.row.status === MesWmMiscIssueStatusEnum.PREPARE"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-misc-issue:delete']"
            v-if="scope.row.status === MesWmMiscIssueStatusEnum.PREPARE"
          >
            删除
          </el-button>
          <!-- 待执行出库：执行出库、取消 -->
          <el-button
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm-misc-issue:finish']"
            v-if="scope.row.status === MesWmMiscIssueStatusEnum.APPROVED"
          >
            执行出库
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm-misc-issue:update']"
            v-if="scope.row.status === MesWmMiscIssueStatusEnum.APPROVED"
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
  <MiscIssueForm ref="formRef" @success="handleRefresh" />
</template>
