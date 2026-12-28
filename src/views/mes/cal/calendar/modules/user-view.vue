<!-- 排班日历 - 按个人视图 -->
<script lang="ts" setup>
import { UserDialogSelect } from '@/views/system/user/components'

import CalendarDateCell from './date-cell.vue'
import CalendarLegend from './legend.vue'
import { useCalendar } from './use-calendar'

const {
  loading,
  currentDate,
  calendarDayMap,
  holidaySet,
  loadHolidays,
  fetchCalendar,
  watchMonth
} = useCalendar()

const userId = ref<number>() // 当前选中的用户编号

/** 查询当前月份的排班日历，按选中人员过滤 */
function doFetch() {
  if (!userId.value) {
    return
  }
  fetchCalendar({ queryType: 'USER', userId: userId.value })
}

/** 查询按钮 / 下拉选人后刷新日历 */
function onUserQuery() {
  doFetch()
}

/** 监听月份切换，重新加载当月排班 */
watchMonth(() => {
  if (userId.value) {
    doFetch()
  }
})

/** 初始化 */
onMounted(async () => {
  await loadHolidays()
})
</script>

<template>
  <div>
    <!-- 顶部：人员选择 -->
    <ElForm :inline="true" label-width="80px" class="mb-10px">
      <ElFormItem label="人员">
        <UserDialogSelect
          v-model="userId"
          placeholder="请输入人员姓名搜索"
          class="!w-200px"
          @change="onUserQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton type="primary" @click="onUserQuery">
          <Icon icon="ep:search" class="mr-5px" /> 查询
        </ElButton>
      </ElFormItem>
    </ElForm>

    <!-- 日历 -->
    <CalendarLegend />
    <ElCalendar v-model="currentDate" v-loading="loading">
      <template #date-cell="{ data }">
        <CalendarDateCell
          :day="data.day"
          :holiday-set="holidaySet"
          :calendar-day-map="calendarDayMap"
        />
      </template>
    </ElCalendar>
  </div>
</template>
