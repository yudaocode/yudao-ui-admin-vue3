<script setup lang="ts">
import type { OaAttendanceWeekReportRespVO } from '@/api/oa/attendance'
import type { FormInstance } from 'element-plus'

import dayjs from 'dayjs'

import { checkPermi } from '@/utils/permission'
import { DICT_TYPE, OA_ATTENDANCE_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { formatDate } from '@/utils/date'
import { getAttendanceWeekReport } from '@/api/oa/attendance'
import { UserDialogSelect } from '@/views/system/user/components'

import OaAttendanceForm from '../../list/oa-attendance-form.vue'

defineOptions({ name: 'OaAttendanceWeekReport' })

const loading = ref(true)
const list = ref<OaAttendanceWeekReportRespVO[]>([])
const queryParams = reactive({
  startDate: getWeekStartDate(dayjs()),
  userId: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OaAttendanceForm>>()

/** 查询考勤周报 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getAttendanceWeekReport({
      startDate: getWeekStartDate(dayjs(queryParams.startDate)),
      userId: queryParams.userId
    })
  } finally {
    loading.value = false
  }
}

const weekDays = computed(() => {
  const weekDayLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  const weekStartDate = dayjs(getWeekStartDate(dayjs(queryParams.startDate)))
  return weekDayLabels.map((label, index) => ({
    label,
    date: weekStartDate.add(index, 'day').format('YYYY-MM-DD')
  }))
})

/** 搜索按钮操作 */
function handleQuery() {
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 切换到上一周 */
function handlePreviousWeek() {
  queryParams.startDate = dayjs(queryParams.startDate).subtract(7, 'day').format('YYYY-MM-DD')
  handleRefresh()
}

/** 切换到本周 */
function handleCurrentWeek() {
  queryParams.startDate = getWeekStartDate(dayjs())
  handleRefresh()
}

/** 切换到下一周 */
function handleNextWeek() {
  queryParams.startDate = dayjs(queryParams.startDate).add(7, 'day').format('YYYY-MM-DD')
  handleRefresh()
}

/** 编辑考勤记录 */
function handleForm(id: number) {
  formRef.value?.open(id)
}

/** 获得日期所在周的周一 */
function getWeekStartDate(date: dayjs.Dayjs) {
  return date.subtract((date.day() + 6) % 7, 'day').format('YYYY-MM-DD')
}

/** 获得打卡展示文案 */
function getClockText(
  attendance: OaAttendanceWeekReportRespVO['dailyAttendances'][number] | undefined,
  attendanceType: number
) {
  const isClockIn = attendanceType === OA_ATTENDANCE_TYPE.CLOCK_IN
  const attendanceTime = isClockIn ? attendance?.clockInTime : attendance?.clockOutTime
  if (!attendanceTime) {
    return '-'
  }
  const status = isClockIn ? attendance?.clockInStatus : attendance?.clockOutStatus
  return `${formatDate(attendanceTime, 'HH:mm:ss')} ${getDictLabel(DICT_TYPE.OA_ATTENDANCE_STATUS, status)}`
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="所在周" prop="startDate">
        <ElDatePicker
          v-model="queryParams.startDate"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="请选择周内任意日期"
          :clearable="false"
          class="!w-220px"
        />
      </ElFormItem>
      <ElFormItem label="员工" prop="userId">
        <UserDialogSelect v-model="queryParams.userId" class="!w-220px" />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handlePreviousWeek">上一周</ElButton>
        <ElButton @click="handleCurrentWeek">本周</ElButton>
        <ElButton @click="handleNextWeek">下一周</ElButton>
        <ElButton type="primary" @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 周报列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" border>
      <ElTableColumn label="员工" prop="userName" align="center" fixed="left" width="120" />
      <ElTableColumn label="部门" prop="deptName" align="center" fixed="left" width="120" />
      <ElTableColumn
        v-for="(day, index) in weekDays"
        :key="day.date"
        :label="`${day.label} ${day.date.slice(5)}`"
        align="center"
        min-width="150"
      >
        <template #default="scope">
          <div class="leading-24px">
            <div>
              上班：
              <ElButton
                v-if="
                  scope.row.dailyAttendances[index].clockInId &&
                  checkPermi(['oa:attendance:update'])
                "
                link
                type="primary"
                @click="handleForm(scope.row.dailyAttendances[index].clockInId)"
              >
                {{ getClockText(scope.row.dailyAttendances[index], OA_ATTENDANCE_TYPE.CLOCK_IN) }}
              </ElButton>
              <span v-else>
                {{ getClockText(scope.row.dailyAttendances[index], OA_ATTENDANCE_TYPE.CLOCK_IN) }}
              </span>
            </div>
            <div>
              下班：
              <ElButton
                v-if="
                  scope.row.dailyAttendances[index].clockOutId &&
                  checkPermi(['oa:attendance:update'])
                "
                link
                type="primary"
                @click="handleForm(scope.row.dailyAttendances[index].clockOutId)"
              >
                {{ getClockText(scope.row.dailyAttendances[index], OA_ATTENDANCE_TYPE.CLOCK_OUT) }}
              </ElButton>
              <span v-else>
                {{ getClockText(scope.row.dailyAttendances[index], OA_ATTENDANCE_TYPE.CLOCK_OUT) }}
              </span>
            </div>
          </div>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>
  <!-- 修改考勤记录 -->
  <OaAttendanceForm ref="formRef" @success="handleRefresh" />
</template>
