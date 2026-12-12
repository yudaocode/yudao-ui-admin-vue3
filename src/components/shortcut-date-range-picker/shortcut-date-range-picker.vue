<script lang="ts" setup>
import dayjs from 'dayjs'
import * as DateUtil from '@/utils/date'

/** 快捷日期范围选择组件 */
defineOptions({ name: 'ShortcutDateRangePicker' })

/** 触发事件：时间范围选中，参数为 YYYY-MM-DD HH:mm:ss 格式的起止时间 */
const emits = defineEmits<{
  change: [times: [string, string]]
}>()

const shortcutDays = ref(7) // 日期快捷天数（单选按钮组），默认 7 天
const times = ref<[string, string]>(['', '']) // 日期范围
const shortcuts = [
  {
    text: '昨天',
    value: () => DateUtil.getDayRange(new Date(), -1)
  },
  {
    text: '最近7天',
    value: () => DateUtil.getLast7Days()
  },
  {
    text: '本月',
    value: () => {
      const date = dayjs()
      // 统计默认截止昨天；每月 1 日兜底为当天，避免逆序范围
      const endDate = date.date() === 1 ? date : date.subtract(1, 'day')
      return DateUtil.getDateRange(date.startOf('month'), endDate)
    }
  },
  {
    text: '最近30天',
    value: () => DateUtil.getLast30Days()
  },
  {
    text: '最近1年',
    value: () => DateUtil.getLast1Year()
  }
] // 日期面板的快捷选项

/** 设置时间范围 */
function setTimes() {
  const beginDate = dayjs().subtract(shortcutDays.value, 'd')
  const yesterday = dayjs().subtract(1, 'd')
  times.value = DateUtil.getDateRange(beginDate, yesterday)
}

/** 快捷日期单选按钮选中 */
function handleShortcutDaysChange() {
  // 设置时间范围
  setTimes()
  // 触发时间范围选中事件
  emitDateRangePicker()
}

/** 触发时间范围选中事件；清空日期时不触发，保留上一次查询 */
function emitDateRangePicker() {
  if (times.value && times.value.length === 2) {
    emits('change', times.value)
  }
}

/** 初始化 */
onMounted(() => {
  handleShortcutDaysChange()
})

defineExpose({ times }) // 暴露当前日期范围，与 change 事件的参数一致
</script>

<template>
  <div class="flex flex-row items-center gap-2">
    <el-radio-group v-model="shortcutDays" @change="handleShortcutDaysChange">
      <el-radio-button :value="1">昨天</el-radio-button>
      <el-radio-button :value="7">最近7天</el-radio-button>
      <el-radio-button :value="30">最近30天</el-radio-button>
    </el-radio-group>
    <el-date-picker
      v-model="times"
      value-format="YYYY-MM-DD HH:mm:ss"
      type="daterange"
      start-placeholder="开始日期"
      end-placeholder="结束日期"
      :default-time="DateUtil.DEFAULT_TIME_RANGE"
      :shortcuts="shortcuts"
      class="!w-240px"
      @change="emitDateRangePicker"
    />
    <slot></slot>
  </div>
</template>
