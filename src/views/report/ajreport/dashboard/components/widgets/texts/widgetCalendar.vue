<template>
  <div class="h-full w-full flex flex-col border border-[#ddd] border-solid" :style="styleObj">
    <div
      class="flex items-center justify-between bg-[rgb(10_115_255)] p-10px text-white"
      :style="headerStyle"
    >
      <button
        class="cursor-pointer border border-[#ddd] rounded-4px border-solid bg-transparent px-10px py-5px text-16px text-white hover:opacity-50"
        :style="headerBtnStyle"
        @click="prevMonth"
        v-if="showButton"
        >&lt;</button
      >
      <div class="text-18px font-bold">{{ currentMonthTitle }}</div>
      <button
        class="cursor-pointer border border-[#ddd] rounded-4px border-solid bg-transparent px-10px py-5px text-16px text-white hover:opacity-50"
        :style="headerBtnStyle"
        @click="nextMonth"
        v-if="showButton"
        >&gt;</button
      >
    </div>

    <div class="h-full flex flex-col">
      <div class="grid grid-cols-[repeat(7,1fr)] bg-[rgb(10_39_50)] text-white" :style="weekStyle">
        <div class="py-8px text-center font-bold" v-for="day in weekdays" :key="day">{{ day }}</div>
      </div>
      <div
        class="grid grid-cols-[repeat(7,1fr)] flex-1 gap-1px bg-[rgb(221_221_221)]"
        :style="dayStyle"
      >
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
            <div class="w-30px font-bold">{{ day.day }}</div>
            <div
              class="flex flex-1 flex-row items-center px-10px text-left"
              v-html="text[day.date] || ''"
            ></div>
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：uncoss DONE：容器、表头、星期栏、日期网格、日期数字和内容的静态样式改成 UnoCSS 类（列宽保持 repeat(7, 1fr)）；日期格按当月、选中、今天等状态切换类名，保留在样式里
import dayjs, { type Dayjs } from 'dayjs'
import { useWidget, widgetProps } from '@/views/report/ajreport/dashboard/components/core/widgets/useWidget'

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
  emitLinkage({ date: data.date }) // 联动：向目标发送所选日期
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
  stopRefresh() // 先停掉上一次的定时任务，避免重复刷新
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
/* 日期格：按当月、选中、今天等状态切换类名 */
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
</style>
