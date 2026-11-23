<template>
  <div class="calendar-container full-box" :style="styleObj">
    <div class="calendar-header" :style="headerStyle">
      <button class="nav-button" :style="headerBtnStyle" @click="prevMonth" v-if="showButton"
        >&lt;</button
      >
      <div class="current-month-title">{{ currentMonthTitle }}</div>
      <button class="nav-button" :style="headerBtnStyle" @click="nextMonth" v-if="showButton"
        >&gt;</button
      >
    </div>

    <div class="calendar-month">
      <div class="weekdays" :style="weekStyle">
        <div class="weekday" v-for="day in weekdays" :key="day">{{ day }}</div>
      </div>
      <div class="days-grid" :style="dayStyle">
        <div
          class="day-cell"
          v-for="day in currentMonthDays"
          :key="day.date"
          :class="{
            'out-of-range': day.isOutOfRange,
            'current-month': day.isCurrentMonth,
            today: day.isToday,
            selected: day.date === selectDayStr
          }"
          :style="cellStyle(day.isToday, day.date === selectDayStr)"
          @click="selectDay(day)"
        >
          <slot name="day" :day="day">
            <div class="day-number">{{ day.day }}</div>
            <div class="day-content" v-html="text[day.date] || ''"></div>
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，取数、定时刷新、联动源和联动目标走共用的 support/useWidget.ts；月份切换、日期格子、选中日期的联动载荷 {date} 和各项颜色不变
// TODO @AI：uncoss
import dayjs, { type Dayjs } from 'dayjs'
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/designer/support/useWidget'

defineOptions({ name: 'widgetCalendar' })

const props = defineProps(widgetProps)
const {
  optionsSetup,
  optionsData,
  optionsStyle: optionsPosition,
  objToOne,
  emitLinkage,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })

const weekdays = ['日', '一', '二', '三', '四', '五', '六']
const currentMonth = shallowRef<Dayjs>(dayjs().startOf('month'))
const startDate = dayjs().format('YYYY-MM-DD')
const endDate = dayjs().format('YYYY-MM-DD')
const text = ref<any>('')
const selectDayStr = ref(dayjs().format('YYYY-MM-DD'))

const rangeStartDate = dayjs(startDate).startOf('day')
const rangeEndDate = dayjs(endDate).endOf('day')
const showButton = computed(() => optionsSetup.value.isButton)
const styleObj = computed(() => {
  const allStyle = optionsPosition.value
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: allStyle.width + 'px',
    height: allStyle.height + 'px',
    left: allStyle.left + 'px',
    top: allStyle.top + 'px',
    background: optionsSetup.value.tableBgColor,
    borderColor: optionsSetup.value.borderColor
  }
})
const headerStyle = computed(() => ({
  background: optionsSetup.value.headerBackground,
  color: optionsSetup.value.headerTextColor,
  justifyContent: optionsSetup.value.isButton ? 'space-between' : 'center'
}))
const headerBtnStyle = computed(() => ({
  background: optionsSetup.value.headerBtnBackground,
  color: optionsSetup.value.headerBtnTextColor
}))
const weekStyle = computed(() => ({
  background: optionsSetup.value.weekBackground,
  color: optionsSetup.value.weekTextColor
}))
const dayStyle = computed(() => ({
  backgroundColor: optionsSetup.value.borderColor
}))
const currentMonthTitle = computed(
  () => `${currentMonth.value.year()}年${currentMonth.value.month() + 1}月`
)

const createDayObject = (date: Dayjs, isCurrentMonth: boolean) => {
  const isToday = date.isSame(dayjs(), 'day')
  const isBeforeRange = date.isBefore(rangeStartDate, 'day')
  const isAfterRange = date.isAfter(rangeEndDate, 'day')
  const isDisabled = isBeforeRange || isAfterRange

  return {
    date: date.format('YYYY-MM-DD'),
    year: date.year(),
    month: date.month(), // 0-11
    day: date.date(), // 1-31
    weekday: date.day(), // 0-6 (0是周日)
    isCurrentMonth,
    isOutOfRange: !isCurrentMonth,
    isToday,
    isBeforeRange,
    isAfterRange,
    isDisabled,
    fullDate: date.toDate()
  }
}

const currentMonthDays = computed(() => {
  const month = currentMonth.value
  const daysInMonth = month.daysInMonth()
  const firstDayOfMonth = dayjs(month).startOf('month')
  const startingDayOfWeek = firstDayOfMonth.day()

  const days: ReturnType<typeof createDayObject>[] = []

  // 添加上个月的日期
  const daysFromPrevMonth = startingDayOfWeek
  const prevMonth = dayjs(month).subtract(1, 'month')
  for (let i = 0; i < daysFromPrevMonth; i++) {
    const day = prevMonth.daysInMonth() - daysFromPrevMonth + i + 1
    days.push(createDayObject(dayjs(prevMonth).date(day), false))
  }

  // 添加当前月的日期
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(createDayObject(dayjs(month).date(day), true))
  }

  // 添加下个月的日期
  const totalCells = daysFromPrevMonth + daysInMonth
  const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7)
  const nextMonthStart = dayjs(month).add(1, 'month')
  for (let i = 1; i <= remainingCells; i++) {
    days.push(createDayObject(dayjs(nextMonthStart).date(i), false))
  }

  return days
})

/** 点日期：选中并向联动目标发送 {date} */
const selectDay = (data) => {
  selectDayStr.value = data.date
  emitLinkage({ date: data.date }) // 联动-源组件逻辑
}

/** 按日期归并成 {日期: 内容} */
const toDateText = (rows) => {
  const obj = {}
  rows.forEach((e) => {
    obj[e.date] = e.data
  })
  return obj
}

/** 数据解析；也是联动目标收到消息时的处理 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  const dynamicData = mapLinkageParams(e, paramsConfig)
  if (optionsData.value.dataType === 'dynamicData') {
    loadDynamicData(dynamicData, optionsData.value.refreshTime, (res) => {
      text.value = toDateText(res)
    })
  } else {
    text.value = toDateText(objToOne(props.value).staticData)
  }
}

const cellStyle = (isToday, isSelected) => {
  if (isSelected) {
    return {
      backgroundColor: optionsSetup.value.selectedBackground,
      color: optionsSetup.value.selectedTextColor
    }
  }
  return {
    backgroundColor: isToday
      ? optionsSetup.value.todayBackground
      : optionsSetup.value.dayBackground,
    color: isToday ? optionsSetup.value.todayTextColor : optionsSetup.value.dayTextColor
  }
}

const prevMonth = () => {
  currentMonth.value = dayjs(currentMonth.value).subtract(1, 'month')
}
const nextMonth = () => {
  currentMonth.value = dayjs(currentMonth.value).add(1, 'month')
}

watch(
  () => props.value,
  () => setOptionsData(),
  { deep: true }
)

onMounted(() => {
  registerLinkageTarget()
  setOptionsData()
})
</script>

<style scoped lang="scss">
.calendar-container {
  display: flex;
  width: 100%;
  height: 100%;
  border: 1px solid #ddd;
  flex-direction: column;
}

.full-box {
  height: 100%;

  .calendar-month {
    display: flex;
    height: 100%;
    flex-direction: column;

    .days-grid {
      flex: 1;
    }
  }
}

.calendar-header {
  display: flex;
  padding: 10px;
  color: #fff;
  background-color: rgb(10 115 255);
  justify-content: space-between;
  align-items: center;
}

.current-month-title {
  font-size: 18px;
  font-weight: bold;
}

.nav-button {
  padding: 5px 10px;
  font-size: 16px;
  color: #fff;
  cursor: pointer;
  background: none;
  border: 1px solid #ddd;
  border-radius: 4px;

  &:hover {
    opacity: 0.5;
  }
}

.weekdays {
  display: grid;
  color: #fff;
  background-color: rgb(10 39 50);
  grid-template-columns: repeat(7, 1fr);
}

.weekday {
  padding: 8px 0;
  font-weight: bold;
  text-align: center;
}

.days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 1px;
  background-color: rgb(221 221 221);
  flex: 1;
}

.day-cell {
  position: relative;
  display: flex;
  width: calc(100% - 0px);
  min-height: 60px;
  padding: 5px;
  cursor: pointer;
  background-color: rgb(0 59 81);
  flex-direction: column;
}

/* 当前月份的日期 */
.day-cell.current-month {
  color: #fff;
  background-color: rgb(0 59 81);
}

.day-cell.selected {
  background-color: rgb(11 180 241);
}

/* 非当前月份的日期 */
.day-cell:not(.current-month) {
  color: #fff;
  background-color: rgb(0 59 81 / 50%);
}

/* 今天日期 */
.day-cell.today {
  color: #000;
  background-color: #e6f7ff;
}

/* 日期范围外的单元格 */
.day-cell.disabled-day {
  color: #999;
  cursor: not-allowed;
  background-color: #e0e0e0;
}

.day-number {
  width: 30px;
  font-weight: bold;
}

.day-content {
  display: flex;
  padding: 0 10px;
  text-align: left;
  flex: 1;
  flex-direction: row;
  align-items: center;
}
</style>
