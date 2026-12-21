<!-- 请假记录 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { HrmAttendanceLeaveRespVO } from '@/api/hrm/attendance/leave'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { formatDate, dateTimeColumnFormatter, getMonthRange } from '@/utils/date'
import download from '@/utils/download'
import { buildSortingField } from '@/utils'
import { exportAttendanceLeave, getAttendanceLeavePage } from '@/api/hrm/attendance/leave'
import { DeptSelect } from '@/views/system/dept/components'

defineOptions({ name: 'HrmAttendanceLeave' })

const message = useMessage()
const router = useRouter()
const loading = ref(true)
const exportLoading = ref(false)
const total = ref(0)
const list = ref<HrmAttendanceLeaveRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const currentMonth = formatDate(new Date(), 'YYYY-MM')
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  month: currentMonth,
  startTime: getMonthRange(currentMonth),
  employeeKeyword: '',
  deptIds: [] as number[],
  types: [] as string[],
  approvalStatus: undefined as number | undefined,
  sortingFields: [] as ReturnType<typeof buildSortingField>[]
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAttendanceLeavePage(getQueryParams())
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 获得请求参数 */
function getQueryParams() {
  const { month: _, ...params } = queryParams
  return params
}

/** 月份变化 */
function handleMonthChange() {
  queryParams.startTime = getMonthRange(queryParams.month)
  handleQuery()
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  queryParams.startTime = getMonthRange(queryParams.month)
  handleQuery()
}

/** 表格排序操作 */
function handleSortChange(params: { prop: string | null; order: string | null }) {
  queryParams.sortingFields = params.order ? [buildSortingField(params)] : []
  handleQuery()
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
    const data = await exportAttendanceLeave(getQueryParams())
    download.excel(data, '请假记录.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 打开审批进度 */
function openProcessDetail(processInstanceId?: string) {
  if (!processInstanceId) {
    return
  }
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: {
      id: processInstanceId
    }
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert title="【考勤】考勤管理" url="https://doc.iocoder.cn/hrm/attendance/" />

  <!-- 搜索工作栏 -->
  <ContentWrap>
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
          @change="handleMonthChange"
        />
      </ElFormItem>
      <ElFormItem label="员工" prop="employeeKeyword">
        <ElInput
          v-model="queryParams.employeeKeyword"
          placeholder="请输入员工姓名或工号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="部门" prop="deptIds">
        <DeptSelect v-model="queryParams.deptIds" multiple class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="请假类型" prop="types">
        <ElSelect
          v-model="queryParams.types"
          placeholder="请选择请假类型"
          clearable
          multiple
          collapse-tags
          class="!w-240px"
        >
          <ElOption
            v-for="item in getStringDictOptions(DICT_TYPE.HRM_ATTENDANCE_LEAVE_TYPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="审批状态" prop="approvalStatus">
        <ElSelect
          v-model="queryParams.approvalStatus"
          placeholder="请选择审批状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          v-hasPermi="['hrm:attendance:leave:export']"
          plain
          :loading="exportLoading"
          @click="handleExport"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      v-loading="loading"
      :data="list"
      :show-overflow-tooltip="true"
      stripe
      @sort-change="handleSortChange"
    >
      <ElTableColumn label="姓名" align="center" prop="employeeName" min-width="110" />
      <ElTableColumn label="工号" align="center" prop="jobNumber" min-width="110" />
      <ElTableColumn label="部门" align="center" prop="deptName" min-width="120" />
      <ElTableColumn label="岗位" align="center" prop="postName" min-width="120" />
      <ElTableColumn label="请假类型" align="center" width="110">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_ATTENDANCE_LEAVE_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="请假开始时间"
        align="center"
        prop="startTime"
        width="170"
        sortable="custom"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="请假结束时间"
        align="center"
        prop="endTime"
        width="170"
        sortable="custom"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="请假天数" align="center" prop="day" width="100" sortable="custom">
        <template #default="scope">{{ scope.row.day || 0 }} 天</template>
      </ElTableColumn>
      <ElTableColumn label="请假事由" align="center" prop="reason" min-width="160" />
      <ElTableColumn label="备注" align="center" prop="remark" min-width="140" />
      <ElTableColumn label="审批状态" align="center" width="110">
        <template #default="scope">
          <dict-tag
            :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
            :value="scope.row.approvalStatus"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="100" fixed="right">
        <template #default="scope">
          <ElButton
            v-if="scope.row.processInstanceId"
            link
            type="primary"
            @click="openProcessDetail(scope.row.processInstanceId)"
          >
            审批进度
          </ElButton>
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
