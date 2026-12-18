<!-- HR 工作台 -->
<script lang="ts" setup>
import type { HrmHomeCalendarItemRespVO, HrmHrHomeStatisticsRespVO } from '@/api/hrm/home'
import { getHrHomeCalendar, getHrHomeStatisticsSummary } from '@/api/hrm/home'
import { HrmHomeCalendarItemType } from '@/utils/constants'

import {
  HrmHomeCalendar,
  HrmHomeEmployeeSurvey,
  HrmHomeRecruitSurvey,
  HrmHomeSalarySurvey,
  HrmHomeTodoSurvey
} from '../components'

defineOptions({ name: 'HrmHrHome' })

const router = useRouter()
const loading = ref(false)
const summary = ref<HrmHrHomeStatisticsRespVO>()
const calendarRef = ref<InstanceType<typeof HrmHomeCalendar>>()

/** 获得首页统计汇总 */
async function getSummary() {
  loading.value = true
  try {
    summary.value = await getHrHomeStatisticsSummary()
  } finally {
    loading.value = false
  }
}

/** 日历事项是否支持跳转详情 */
function isCalendarItemClickable(item: HrmHomeCalendarItemRespVO) {
  return item.type !== HrmHomeCalendarItemType.NOTE && !!item.typeId
}

/** 打开日历事项详情 */
function openCalendarItem(item: HrmHomeCalendarItemRespVO) {
  if (!item.typeId) {
    return
  }
  if (item.type === HrmHomeCalendarItemType.RECRUIT) {
    router.push({ name: 'HrmRecruitCandidateDetail', params: { id: item.typeId } })
    return
  }
  router.push({ name: 'HrmEmployeeDetail', params: { id: item.typeId } })
}

/** 初始化 */
onMounted(() => {
  getSummary()
  calendarRef.value?.refresh()
})
</script>

<template>
  <doc-alert title="【组织】工作台、组织架构" url="https://doc.iocoder.cn/hrm/organization/" />

  <div v-loading="loading">
    <div class="mb-16px text-24px text-[var(--el-text-color-primary)] leading-28px">
      HR 工作台
    </div>
    <el-row :gutter="16" align="top">
      <el-col :span="16">
        <HrmHomeEmployeeSurvey :survey="summary?.employeeSurvey" />
        <HrmHomeRecruitSurvey :survey="summary?.recruitSurvey" />
        <HrmHomeSalarySurvey :survey="summary?.salarySurvey" />
      </el-col>

      <el-col :span="8">
        <HrmHomeTodoSurvey :survey="summary?.todoSurvey" />
        <HrmHomeCalendar
          ref="calendarRef"
          :get-calendar-items="getHrHomeCalendar"
          :is-item-clickable="isCalendarItemClickable"
          @item-click="openCalendarItem"
        />
      </el-col>
    </el-row>
  </div>
</template>
