<!-- 盘点任务列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmStockTakingTaskPageReqVO,
  MesWmStockTakingTaskRespVO
} from '@/api/mes/wm/stocktaking/task'

import {
  cancelStockTaking,
  deleteStockTaking,
  exportStockTaking,
  getStockTakingPage
} from '@/api/mes/wm/stocktaking/task'
import { DICT_TYPE, MesWmStockTakingTaskStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'

import StockTakingForm from './modules/form.vue'

defineOptions({ name: 'MesWmStockTakingTaking' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmStockTakingTaskRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmStockTakingTaskPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined,
  status: undefined,
  takingDate: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof StockTakingForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getStockTakingPage(queryParams)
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

/** 新增、编辑、提交、执行或查看盘点任务 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消盘点任务 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该盘点任务？取消后不可恢复。')
    await cancelStockTaking(id)
    message.success('取消成功')
    await handleRefresh()
  } catch {}
}

/** 删除盘点任务 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteStockTaking(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出盘点任务 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportStockTaking(queryParams)
    download.excel(data, '盘点任务.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【仓库】库存盘点" url="https://doc.iocoder.cn/mes/wm/stocktaking/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="100px"
      class="-mb-15px"
    >
      <el-form-item label="盘点类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择盘点类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_STOCK_TAKING_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="任务编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入任务编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="任务名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入任务名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="盘点日期" prop="takingDate">
        <el-date-picker
          v-model="queryParams.takingDate"
          type="daterange"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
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
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_STOCK_TAKING_TASK_STATUS)"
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
          v-hasPermi="['mes:wm-stock-taking-task:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-stock-taking-task:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="任务编码" align="center" prop="code" min-width="160">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="任务名称" align="center" prop="name" min-width="160" />
      <el-table-column label="盘点类型" align="center" prop="type" min-width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_STOCK_TAKING_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="盘点方案" align="center" prop="planName" min-width="180" />
      <el-table-column
        label="盘点日期"
        align="center"
        prop="takingDate"
        :formatter="dateColumnFormatter"
        min-width="180"
      />
      <el-table-column label="盘点人" align="center" prop="userNickname" min-width="120" />
      <el-table-column label="单据状态" align="center" prop="status" min-width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_STOCK_TAKING_TASK_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="360" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、提交、删除 -->
          <el-button
            v-if="scope.row.status === MesWmStockTakingTaskStatusEnum.PREPARE"
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-stock-taking-task:update']"
          >
            编辑
          </el-button>
          <el-button
            v-if="scope.row.status === MesWmStockTakingTaskStatusEnum.PREPARE"
            link
            type="success"
            @click="handleForm('submit', scope.row.id)"
            v-hasPermi="['mes:wm-stock-taking-task:update']"
          >
            提交
          </el-button>
          <el-button
            v-if="scope.row.status === MesWmStockTakingTaskStatusEnum.PREPARE"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-stock-taking-task:delete']"
          >
            删除
          </el-button>
          <!-- 审批中：执行盘点、取消 -->
          <el-button
            v-if="scope.row.status === MesWmStockTakingTaskStatusEnum.APPROVING"
            link
            type="success"
            @click="handleForm('execute', scope.row.id)"
            v-hasPermi="['mes:wm-stock-taking-task:update']"
          >
            执行盘点
          </el-button>
          <el-button
            v-if="scope.row.status === MesWmStockTakingTaskStatusEnum.APPROVING"
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm-stock-taking-task:update']"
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
  <StockTakingForm ref="formRef" @success="handleRefresh" />
</template>
