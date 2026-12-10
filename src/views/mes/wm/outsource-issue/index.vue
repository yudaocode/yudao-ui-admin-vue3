<!-- 外协发料单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmOutsourceIssuePageReqVO,
  MesWmOutsourceIssueRespVO
} from '@/api/mes/wm/outsource-issue'

import {
  cancelOutsourceIssue,
  deleteOutsourceIssue,
  exportOutsourceIssue,
  getOutsourceIssuePage
} from '@/api/mes/wm/outsource-issue'
import { DICT_TYPE } from '@/utils/dict'
import download from '@/utils/download'
import { dateFormatter2 } from '@/utils/formatTime'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import { MesWmOutsourceIssueStatusEnum } from '@/views/mes/utils/constants'

import OutsourceIssueForm from './modules/form.vue'

defineOptions({ name: 'MesWmOutsourceIssue' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmOutsourceIssueRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmOutsourceIssuePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  vendorId: undefined,
  issueDate: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OutsourceIssueForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOutsourceIssuePage(queryParams)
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

/** 新增、编辑或查看外协发料单 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消外协发料单 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该外协发料单？取消后不可恢复。')
    await cancelOutsourceIssue(id)
    message.success('取消成功')
    await handleRefresh()
  } catch {}
}

/** 删除外协发料单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteOutsourceIssue(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出外协发料单 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportOutsourceIssue(queryParams)
    download.excel(data, '外协发料单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【仓库】外协发料、外协入库" url="https://doc.iocoder.cn/mes/wm/outsource/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="发料单编号" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入发料单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="发料单名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入发料单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="供应商" prop="vendorId">
        <MdVendorSelect v-model="queryParams.vendorId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="发料日期" prop="issueDate">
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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-outsource-issue:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-outsource-issue:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="发料单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="发料单名称" align="center" prop="name" min-width="150" />
      <el-table-column label="生产工单号" align="center" prop="workOrderCode" min-width="140" />
      <el-table-column label="供应商名称" align="center" prop="vendorName" min-width="120" />
      <el-table-column
        label="发料日期"
        align="center"
        prop="issueDate"
        :formatter="dateFormatter2"
        width="180px"
      />
      <el-table-column label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_OUTSOURCE_ISSUE_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-outsource-issue:update']"
            v-if="scope.row.status === MesWmOutsourceIssueStatusEnum.PREPARE"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-outsource-issue:delete']"
            v-if="scope.row.status === MesWmOutsourceIssueStatusEnum.PREPARE"
          >
            删除
          </el-button>
          <!-- 待拣货：执行拣货、取消 -->
          <el-button
            link
            type="success"
            @click="handleForm('stock', scope.row.id)"
            v-hasPermi="['mes:wm-outsource-issue:update']"
            v-if="scope.row.status === MesWmOutsourceIssueStatusEnum.APPROVING"
          >
            执行拣货
          </el-button>
          <!-- 待执行出库：执行领出、取消 -->
          <el-button
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm-outsource-issue:finish']"
            v-if="scope.row.status === MesWmOutsourceIssueStatusEnum.APPROVED"
          >
            执行领出
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm-outsource-issue:update']"
            v-if="
              [
                MesWmOutsourceIssueStatusEnum.APPROVING,
                MesWmOutsourceIssueStatusEnum.APPROVED
              ].includes(scope.row.status)
            "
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
  <OutsourceIssueForm ref="formRef" @success="handleRefresh" />
</template>
