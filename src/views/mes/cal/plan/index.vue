<!-- 排班计划列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesCalPlanPageReqVO, MesCalPlanRespVO } from '@/api/mes/cal/plan'

import { deletePlan, exportPlan, getPlanPage } from '@/api/mes/cal/plan'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateFormatter, dateFormatter2 } from '@/utils/date'
import { MesCalPlanStatusEnum } from '@/views/mes/utils/constants'

import CalPlanForm from './modules/form.vue'

defineOptions({ name: 'MesCalPlan' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesCalPlanRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesCalPlanPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  startDate: undefined,
  endDate: undefined,
  shiftType: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof CalPlanForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPlanPage(queryParams)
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

/** 新增、编辑或查看排班计划 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除排班计划 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deletePlan(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出排班计划 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportPlan(queryParams)
    download.excel(data, '排班计划.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【排班】排班计划、排班日历" url="https://doc.iocoder.cn/mes/cal/calendar/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="85px"
    >
      <el-form-item label="计划编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入计划编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="计划名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入计划名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="开始日期" prop="startDate">
        <el-date-picker
          v-model="queryParams.startDate"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="结束日期" prop="endDate">
        <el-date-picker
          v-model="queryParams.endDate"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="轮班方式" prop="shiftType">
        <el-select
          v-model="queryParams.shiftType"
          placeholder="请选择轮班方式"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_CAL_SHIFT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_CAL_PLAN_STATUS)"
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
          v-hasPermi="['mes:cal-plan:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:cal-plan:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="计划编码" align="center" prop="code" min-width="120">
        <template #default="scope">
          <el-link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column label="计划名称" align="center" prop="name" min-width="150" />
      <el-table-column label="班组类型" align="center" prop="calendarType" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_CAL_CALENDAR_TYPE" :value="scope.row.calendarType" />
        </template>
      </el-table-column>
      <el-table-column
        label="开始日期"
        align="center"
        prop="startDate"
        :formatter="dateFormatter2"
        width="180px"
      />
      <el-table-column
        label="结束日期"
        align="center"
        prop="endDate"
        :formatter="dateFormatter2"
        width="180px"
      />
      <el-table-column label="轮班方式" align="center" prop="shiftType" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_CAL_SHIFT_TYPE" :value="scope.row.shiftType" />
        </template>
      </el-table-column>
      <el-table-column label="倒班方式" align="center" prop="shiftMethod" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_CAL_SHIFT_METHOD" :value="scope.row.shiftMethod" />
        </template>
      </el-table-column>
      <el-table-column label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_CAL_PLAN_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="120">
        <template #default="scope">
          <el-button
            v-if="scope.row.status === MesCalPlanStatusEnum.PREPARE"
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:cal-plan:update']"
          >
            编辑
          </el-button>
          <el-button
            v-if="scope.row.status === MesCalPlanStatusEnum.PREPARE"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:cal-plan:delete']"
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
  <CalPlanForm ref="formRef" @success="handleRefresh" />
</template>
