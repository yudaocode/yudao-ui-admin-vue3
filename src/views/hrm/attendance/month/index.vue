<!-- 月度考勤管理 -->
<script lang="ts" setup>
import type { HrmAttendanceMonthRecordRespVO } from '@/api/hrm/attendance/statistics'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatDate } from '@/utils/date'
import {
  exportAttendanceMonthRecord,
  getAttendanceMonthRecordPage
} from '@/api/hrm/attendance/statistics'
import { DeptSelect } from '@/views/system/dept/components'
import { formatHrmDays, formatHrmMoney } from '@/views/hrm/utils'

defineOptions({ name: 'HrmAttendanceMonth' })

const message = useMessage()
const router = useRouter()
const loading = ref(false)
const exportLoading = ref(false)
const total = ref(0)
const list = ref<HrmAttendanceMonthRecordRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  month: formatDate(new Date(), 'YYYY-MM'),
  search: '',
  deptIds: [] as number[],
  fullAttendance: undefined as boolean | undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAttendanceMonthRecordPage(getQueryParams())
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看月度考勤详情 */
function handleDetail(row: HrmAttendanceMonthRecordRespVO) {
  router.push({
    name: 'HrmAttendanceMonthDetail',
    params: {
      employeeId: row.employeeId
    },
    query: {
      year: row.year,
      month: row.month
    }
  })
}

/** 导出按钮操作 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportAttendanceMonthRecord(getQueryParams())
    download.excel(data, '员工月度考勤汇总.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 构建查询参数 */
function getQueryParams() {
  const [year, month] = queryParams.month.split('-').map(Number)
  return {
    ...queryParams,
    year,
    month
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert title="【考勤】考勤管理" url="https://doc.iocoder.cn/hrm/attendance/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="月份" prop="month">
        <ElDatePicker
          v-model="queryParams.month"
          type="month"
          value-format="YYYY-MM"
          :clearable="false"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="员工" prop="search">
        <ElInput
          v-model="queryParams.search"
          placeholder="请输入员工姓名或工号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="部门" prop="deptIds">
        <DeptSelect v-model="queryParams.deptIds" multiple class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="是否全勤" prop="fullAttendance">
        <ElSelect
          v-model="queryParams.fullAttendance"
          placeholder="请选择"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.HRM_ATTENDANCE_YES_NO)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value === 1"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          plain
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['hrm:attendance:statistics:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true">
      <ElTableColumn label="员工" prop="employeeName" fixed="left" min-width="120">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['hrm:attendance:statistics:query']"
          >
            {{ scope.row.employeeName }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="工号" prop="jobNumber" min-width="110" />
      <ElTableColumn label="部门" prop="deptName" min-width="120" />
      <ElTableColumn label="岗位" prop="postName" min-width="120" />
      <ElTableColumn label="应出勤天数" prop="attendDays" width="110" />
      <ElTableColumn label="实际出勤天数" width="120">
        <template #default="scope">{{ formatHrmDays(scope.row.actualDays) }}</template>
      </ElTableColumn>
      <ElTableColumn label="迟到时长（分钟）" prop="lateMinute" width="140" />
      <ElTableColumn label="迟到次数" prop="lateCount" width="100" />
      <ElTableColumn label="早退时长（分钟）" prop="earlyMinute" width="140" />
      <ElTableColumn label="早退次数" prop="earlyCount" width="100" />
      <ElTableColumn label="旷工天数" width="100">
        <template #default="scope">{{ formatHrmDays(scope.row.absenteeismDays) }}</template>
      </ElTableColumn>
      <ElTableColumn label="缺卡次数" prop="misscardCount" width="100" />
      <ElTableColumn label="请假天数" width="100">
        <template #default="scope">{{ formatHrmDays(scope.row.leaveDays) }}</template>
      </ElTableColumn>
      <ElTableColumn label="考勤扣款" width="110">
        <template #default="scope">
          {{ formatHrmMoney(scope.row.attendanceDeductAmount) }} 元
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
</template>
