<!-- 每日考勤详情 -->
<script lang="ts" setup>
import type { HrmAttendanceDailyDetailRespVO } from '@/api/hrm/attendance/statistics'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, dateTimeColumnFormatter } from '@/utils/date'
import { getAttendanceDailyDetail } from '@/api/hrm/attendance/statistics'

defineOptions({ name: 'HrmAttendanceClockDailyDetail' })

const dialogVisible = ref(false) // 弹窗的是否展示
const loading = ref(false) // 详情的加载中
const detailData = ref<HrmAttendanceDailyDetailRespVO>() // 每日考勤详情
const dialogTitle = computed(() => {
  if (!detailData.value) {
    return '每日考勤详情'
  }
  return `${detailData.value.employeeName || ''} ${formatDate(detailData.value.attendanceTime, 'YYYY-MM-DD')}`
})

/** 打开弹窗 */
async function open(employeeId: number, attendanceDate: string) {
  dialogVisible.value = true
  loading.value = true
  detailData.value = undefined
  try {
    // 获取详情数据
    detailData.value = await getAttendanceDailyDetail({
      employeeId,
      attendanceTime: formatDate(attendanceDate, 'YYYY-MM-DD HH:mm:ss')
    })
  } finally {
    loading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="820px">
    <div v-loading="loading">
      <ElDescriptions v-if="detailData" :column="2" border>
        <ElDescriptionsItem label="班次">{{ detailData.shiftName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="考勤结果">
          {{ detailData.attendanceResult }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="应打卡次数">
          {{ detailData.requiredClockCount || 0 }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="实际打卡次数">
          {{ detailData.clockList?.length || 0 }}
        </ElDescriptionsItem>
      </ElDescriptions>
      <ElTable :data="detailData?.clockList || []" class="mt-16px">
        <ElTableColumn label="打卡类型" prop="type" width="110">
          <template #default="scope">
            <dict-tag :type="DICT_TYPE.HRM_ATTENDANCE_CLOCK_TYPE" :value="scope.row.type" />
          </template>
        </ElTableColumn>
        <ElTableColumn
          label="应打卡时间"
          prop="attendanceTime"
          width="170"
          :formatter="dateTimeColumnFormatter"
        />
        <ElTableColumn
          label="打卡时间"
          prop="clockTime"
          width="170"
          :formatter="dateTimeColumnFormatter"
        />
        <ElTableColumn label="状态" prop="status" width="90">
          <template #default="scope">
            <dict-tag :type="DICT_TYPE.HRM_ATTENDANCE_CLOCK_STATUS" :value="scope.row.status" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="地点" prop="address" min-width="140" show-overflow-tooltip />
      </ElTable>
    </div>
    <template #footer>
      <ElButton @click="dialogVisible = false">关闭</ElButton>
    </template>
  </Dialog>
</template>
