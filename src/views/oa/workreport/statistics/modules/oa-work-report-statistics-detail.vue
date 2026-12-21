<script setup lang="ts">
import type { OaWorkReportStatisticsReqVO, OaWorkReportUserStatisticsVO } from '@/api/oa/workreport'
import dayjs from 'dayjs'

import { formatDate, dateTimeColumnFormatter, dateColumnFormatter } from '@/utils/date'
import { DICT_TYPE, OA_WORK_REPORT_TYPE } from '@/utils/constants'
import { getWorkReportWeekStart } from '@/views/oa/utils'

import OaWorkReportForm from '../../oa-work-report-form.vue'

defineOptions({ name: 'OaWorkReportStatisticsDetail' })

const dialogVisible = ref(false) // 弹窗是否显示
const detailTab = ref('submitted') // 汇报明细当前 Tab
const currentUser = ref<OaWorkReportUserStatisticsVO>() // 当前查看的员工
const queryParams = ref<OaWorkReportStatisticsReqVO>({
  type: OA_WORK_REPORT_TYPE.DAILY,
  startTime: '',
  endTime: '',
  queryStartTime: '',
  queryEndTime: ''
}) // 当前明细的统计条件
const workReportFormRef = ref<InstanceType<typeof OaWorkReportForm>>() // 工作汇报详情 Ref

const missingRows = computed(() =>
  (currentUser.value?.missingPeriodKeys || []).map((periodKey) => {
    const periodStartTime =
      queryParams.value.type === OA_WORK_REPORT_TYPE.WEEKLY
        ? getWorkReportWeekStart(periodKey)
        : dayjs(
            queryParams.value.type === OA_WORK_REPORT_TYPE.MONTHLY ? periodKey + '-01' : periodKey
          )
    const startTime = periodStartTime.isBefore(queryParams.value.startTime, 'day')
      ? dayjs(queryParams.value.startTime)
      : periodStartTime
    return {
      periodKey,
      startDate: startTime.format('YYYY-MM-DD'),
      weekDay: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][startTime.day()],
      overdueDays: Math.max(0, dayjs().startOf('day').diff(startTime.startOf('day'), 'day'))
    }
  })
) // 未填明细，逾期从统计范围内的周期起始日期计算

/** 打开弹窗 */
function open(
  user: OaWorkReportUserStatisticsVO,
  tab: string,
  params: OaWorkReportStatisticsReqVO
) {
  // 1. 回填员工及统计条件
  currentUser.value = user
  detailTab.value = tab
  queryParams.value = { ...params }

  // 2. 展示汇报明细
  dialogVisible.value = true
}

/** 打开工作汇报详情 */
function openReportDetail(id: number) {
  workReportFormRef.value?.open('detail', id)
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`${currentUser?.userName || ''}的汇报明细`" width="760px">
    <ElDescriptions :column="3" class="mb-16px">
      <ElDescriptionsItem label="姓名">{{ currentUser?.userName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="部门">{{ currentUser?.deptName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="统计周期">
        {{ formatDate(queryParams.startTime, 'YYYY-MM-DD') }} 至
        {{ formatDate(queryParams.endTime, 'YYYY-MM-DD') }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <ElTabs v-model="detailTab">
      <ElTabPane :label="`已填 ${currentUser?.submittedReports.length || 0}`" name="submitted">
        <ElTable :data="currentUser?.submittedReports || []" max-height="360">
          <ElTableColumn
            label="日期"
            prop="startTime"
            :formatter="dateColumnFormatter"
            width="120"
          />
          <ElTableColumn label="汇报标题" prop="title" min-width="260" show-overflow-tooltip>
            <template #default="scope">
              <ElLink type="primary" :underline="false" @click="openReportDetail(scope.row.id)">
                {{ scope.row.title }}
              </ElLink>
            </template>
          </ElTableColumn>
          <ElTableColumn label="状态" width="100">
            <template #default="scope">
              <dict-tag :type="DICT_TYPE.OA_WORK_REPORT_STATUS" :value="scope.row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="提交时间"
            prop="createTime"
            :formatter="dateTimeColumnFormatter"
            width="170"
          />
        </ElTable>
      </ElTabPane>
      <ElTabPane :label="`未填 ${currentUser?.missingCount || 0}`" name="missing">
        <ElTable :data="missingRows" max-height="360">
          <ElTableColumn type="index" label="序号" width="60" />
          <ElTableColumn
            v-if="queryParams.type !== OA_WORK_REPORT_TYPE.DAILY"
            :label="queryParams.type === OA_WORK_REPORT_TYPE.WEEKLY ? '周次' : '月份'"
            prop="periodKey"
            width="130"
          />
          <ElTableColumn
            :label="queryParams.type === OA_WORK_REPORT_TYPE.DAILY ? '应填日期' : '起始日期'"
            prop="startDate"
            width="130"
          />
          <ElTableColumn
            v-if="queryParams.type === OA_WORK_REPORT_TYPE.DAILY"
            label="星期"
            prop="weekDay"
            width="100"
          />
          <ElTableColumn label="逾期天数" prop="overdueDays" width="110" />
        </ElTable>
      </ElTabPane>
    </ElTabs>
  </Dialog>

  <!-- 工作汇报详情 -->
  <OaWorkReportForm ref="workReportFormRef" />
</template>
