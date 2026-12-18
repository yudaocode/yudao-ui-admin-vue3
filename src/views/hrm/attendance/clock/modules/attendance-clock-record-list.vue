<script lang="ts" setup>
import type { HrmAttendanceClockRespVO } from '@/api/hrm/attendance/clock'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE, HrmAttendanceClockSource } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatDate, dateTimeColumnFormatter, getMonthRange } from '@/utils/date'
import {
  deleteAttendanceClock,
  deleteAttendanceClockList,
  exportAttendanceClock,
  getAttendanceClockPage
} from '@/api/hrm/attendance/clock'
import { DeptSelect } from '@/views/system/dept/components'

import AttendanceClockForm from './attendance-clock-form.vue'

/** 打卡记录列表 */
defineOptions({ name: 'HrmAttendanceClockRecordList' })

const message = useMessage()
const { t } = useI18n()
const loading = ref(false)
const exportLoading = ref(false)
const batchDeleteLoading = ref(false)
const total = ref(0)
const list = ref<HrmAttendanceClockRespVO[]>([])
const checkedIds = ref<number[]>([])
const month = ref(formatDate(new Date(), 'YYYY-MM'))
const queryFormRef = ref<FormInstance>()
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  search: '',
  deptIds: [] as number[],
  type: undefined as number | undefined,
  address: '',
  sourceTypes: [] as number[],
  attendanceTime: [] as string[]
})

/** 监听月份变化 */
watch(
  month,
  (value) => {
    queryParams.attendanceTime = getMonthRange(value)
  },
  { immediate: true }
)

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAttendanceClockPage(queryParams)
    list.value = data.list
    total.value = data.total
    checkedIds.value = []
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
  month.value = formatDate(new Date(), 'YYYY-MM')
  handleQuery()
}

const formRef = ref<InstanceType<typeof AttendanceClockForm>>()

/** 新增或编辑考勤打卡 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除考勤打卡 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
    // 发起删除
    await deleteAttendanceClock(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 选中行操作 */
function handleSelectionChange(rows: HrmAttendanceClockRespVO[]) {
  checkedIds.value = rows.map((row) => row.id!)
}

/** 是否为管理员补录 */
function isManualClock(row: HrmAttendanceClockRespVO) {
  return row.sourceType === HrmAttendanceClockSource.MANUAL
}

/** 批量删除考勤打卡 */
async function handleDeleteBatch() {
  if (checkedIds.value.length === 0) {
    return
  }
  try {
    await message.confirm(
      `确定删除选中的 ${checkedIds.value.length} 条打卡记录吗？删除后会立即影响日/月考勤统计。`
    )
    // 发起批量删除
    batchDeleteLoading.value = true
    // 发起删除
    await deleteAttendanceClockList(checkedIds.value)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } finally {
    batchDeleteLoading.value = false
  }
}

/** 导出按钮操作 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportAttendanceClock(queryParams)
    download.excel(data, '打卡记录.xls')
  } catch {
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
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="月份">
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          :clearable="false"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="员工" prop="search">
        <el-input
          v-model="queryParams.search"
          placeholder="请输入员工姓名或工号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="部门" prop="deptIds">
        <DeptSelect v-model="queryParams.deptIds" multiple class="!w-240px" />
      </el-form-item>
      <el-form-item label="打卡类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择打卡类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.HRM_ATTENDANCE_CLOCK_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="打卡地点" prop="address">
        <el-input
          v-model="queryParams.address"
          placeholder="请输入打卡地点"
          clearable
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="打卡来源" prop="sourceTypes">
        <el-select
          v-model="queryParams.sourceTypes"
          placeholder="请选择打卡来源"
          clearable
          multiple
          collapse-tags
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.HRM_ATTENDANCE_CLOCK_SOURCE)"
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
          v-hasPermi="['hrm:attendance:clock:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          :loading="batchDeleteLoading"
          @click="handleDeleteBatch"
          v-hasPermi="['hrm:attendance:clock:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
        <el-button
          plain
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['hrm:attendance:clock:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="48" :selectable="isManualClock" />
      <el-table-column label="员工" prop="employeeName" width="100" show-overflow-tooltip />
      <el-table-column label="工号" prop="jobNumber" width="100" show-overflow-tooltip />
      <el-table-column label="部门" prop="deptName" width="120" show-overflow-tooltip />
      <el-table-column label="岗位" prop="postName" width="120" show-overflow-tooltip />
      <el-table-column label="打卡类型" prop="type" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_ATTENDANCE_CLOCK_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column
        label="应打卡时间"
        prop="attendanceTime"
        width="170"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column
        label="打卡时间"
        prop="clockTime"
        width="170"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="状态" prop="status" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_ATTENDANCE_CLOCK_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="打卡来源" prop="sourceType" width="105">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_ATTENDANCE_CLOCK_SOURCE" :value="scope.row.sourceType" />
        </template>
      </el-table-column>
      <el-table-column label="打卡地点" prop="address" width="130" show-overflow-tooltip />
      <el-table-column label="备注" prop="remark" min-width="140" show-overflow-tooltip />
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            :disabled="!isManualClock(scope.row)"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['hrm:attendance:clock:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            :disabled="!isManualClock(scope.row)"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['hrm:attendance:clock:delete']"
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

  <!-- 打卡记录表单弹窗：添加/修改 -->
  <AttendanceClockForm ref="formRef" @success="handleRefresh" />
</template>
