<script lang="ts" setup>
import {
  DEFAULT_TIME_RANGE,
  getDayRange,
  getLast1Year,
  getLastNDays,
  getLastWeekRange,
  getThisMonthRange,
  getThisWeekRange
} from '@/utils/date'

/** 快捷日期范围选择组件 */
defineOptions({ name: 'ShortcutDateRangePicker' })

/** 触发事件：时间范围选中，参数为 YYYY-MM-DD HH:mm:ss 格式的起止时间 */
const emits = defineEmits<{
  change: [times: [string, string]]
}>()

const shortcutDays = ref(7) // 日期快捷天数（单选按钮组），默认 7 天
const times = ref<[string, string]>(['', '']) // 日期范围
const shortcuts = [
  { text: '今天', value: () => getDayRange(new Date(), 0) },
  { text: '昨天', value: () => getLastNDays(1) },
  { text: '最近7天', value: () => getLastNDays(7) },
  { text: '最近30天', value: () => getLastNDays(30) },
  { text: '本周', value: getThisWeekRange },
  { text: '上周', value: getLastWeekRange },
  { text: '本月', value: getThisMonthRange },
  { text: '最近1年', value: getLast1Year }
] // 日期面板的快捷选项

/** 快捷日期单选按钮选中 */
function handleShortcutDaysChange() {
  times.value = getLastNDays(shortcutDays.value)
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
      :default-time="DEFAULT_TIME_RANGE"
      :shortcuts="shortcuts"
      class="!w-240px"
      @change="emitDateRangePicker"
    />
    <slot></slot>
  </div>
</template>
