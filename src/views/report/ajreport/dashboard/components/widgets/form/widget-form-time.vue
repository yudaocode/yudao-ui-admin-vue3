<!--
 * @Author: qianlishi qianlishi@anji-plus.com
 * @Date: 2023-03-06 15:38:10
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-04-20 13:54:57
-->
<script lang="ts" setup>
import type { Dayjs } from 'dayjs'

import dayjs from 'dayjs'

import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetFormTime' })

const props = defineProps(widgetProps)
const { optionsSetup, optionsStyle, emitLinkage, registerLinkageTarget } = useWidget(props)
const message = useMessage()

const timeValue = ref<string[] | ''>('')
let lastValue: string[] | '' = '' // 选择器上一次的值：新选的时间不合法时恢复成它

// 日期时间快捷选项（Element Plus：shortcuts，value 返回 [start, end]）
const shortcuts = [
  {
    text: '今天',
    value: () => [dayjs().startOf('day').toDate(), dayjs().endOf('day').toDate()]
  },
  {
    text: '昨天',
    value: () => [
      dayjs().subtract(1, 'day').startOf('day').toDate(),
      dayjs().subtract(1, 'day').endOf('day').toDate()
    ]
  },
  {
    text: '最近一周',
    value: () => [dayjs().subtract(6, 'day').startOf('day').toDate(), dayjs().endOf('day').toDate()]
  },
  {
    text: '最近一个月',
    value: () => [
      dayjs().subtract(1, 'month').startOf('day').toDate(),
      dayjs().endOf('day').toDate()
    ]
  },
  {
    text: '最近三个月',
    value: () => [
      dayjs().subtract(3, 'month').startOf('day').toDate(),
      dayjs().endOf('day').toDate()
    ]
  },
  {
    text: '最近半年',
    value: () => [
      dayjs().subtract(6, 'month').startOf('day').toDate(),
      dayjs().endOf('day').toDate()
    ]
  },
  {
    text: '最近一年',
    value: () => [
      dayjs().subtract(1, 'year').startOf('day').toDate(),
      dayjs().endOf('day').toDate()
    ]
  }
]

/**
 * 快捷选项：配置「启用快捷选择」关闭时不显示；旧大屏没有这项配置，按开启处理。
 * 配置了可选范围时只保留起止都可选的快捷项：Element Plus 点快捷项不经过 disabled-date
 */
const shortcutOptions = computed(() => {
  if (optionsSetup.value.shortcuts === false) {
    return []
  }
  if (!hasRange.value) {
    return shortcuts
  }
  return shortcuts.filter((item) => item.value().every((date) => !isOutOfRange(dayjs(date))))
})

/** 选择器的 key：选择器类型、快捷项变化时重建，Element Plus 的月份面板只在创建时读取一次快捷项 */
const pickerKey = computed(
  () => pickerType.value + '|' + shortcutOptions.value.map((item) => item.text).join(',')
)

const RANGE_UNITS = ['year', 'month', 'day'] as const // 可选范围的单位：年、月、天；其他值按月（配置的默认单位）
type RangeUnit = (typeof RANGE_UNITS)[number]

/** 转成范围单位，不合法时按月 */
function toRangeUnit(value: unknown): RangeUnit {
  return RANGE_UNITS.includes(value as RangeUnit) ? (value as RangeUnit) : 'month'
}

/** 可选范围的数量：为空、不是数字或小于 0 时不限制 */
function toRangeCount(value: unknown): number | undefined {
  if (value === '' || value === null || value === undefined) {
    return undefined
  }
  const count = Number(value)
  return Number.isFinite(count) && count >= 0 ? Math.floor(count) : undefined
}

/** 是否配置了可选范围（往前、往后任一数量有效）；没有配置时日期、快捷项都不限制 */
const hasRange = computed(
  () =>
    toRangeCount(optionsSetup.value.beforeNumber) !== undefined ||
    toRangeCount(optionsSetup.value.afterNumber) !== undefined
)

/**
 * 是否超出可选范围：以今天为基准，早于往前 N 个单位、晚于往后 N 个单位的日期不可选，边界当天可选；
 * 月份选择器按月比较，边界所在的月可选
 */
function isOutOfRange(date: Dayjs) {
  const setup = optionsSetup.value
  const granularity = pickerType.value === 'monthrange' ? 'month' : 'day'
  const today = dayjs().startOf('day')
  const before = toRangeCount(setup.beforeNumber)
  if (
    before !== undefined &&
    date.isBefore(today.subtract(before, toRangeUnit(setup.beforeType)), granularity)
  ) {
    return true
  }
  const after = toRangeCount(setup.afterNumber)
  return (
    after !== undefined && date.isAfter(today.add(after, toRangeUnit(setup.afterType)), granularity)
  )
}

/** 超出可选范围的日期不可选 */
function disabledDate(time: Date) {
  return isOutOfRange(dayjs(time))
}

const styleObj = computed(() => ({
  position: props.ispreview ? 'absolute' : 'static',
  width: optionsStyle.value.width + 'px',
  height: optionsStyle.value.height + 'px',
  left: optionsStyle.value.left + 'px',
  top: optionsStyle.value.top + 'px',
  background: optionsSetup.value.select_background
}))

/**
 * 日期类型（配置项 dateType）对应的选择器类型与输出格式；取值沿用 AJ 的编码，未知值按 datetimerange。
 * monthrange 输出 YYYYMM、monthrange2 输出 YYYY-MM、daterange2 输出 YYYYMMDD
 */
type PickerType = 'datetimerange' | 'daterange' | 'monthrange'
const DATE_TYPES: Record<string, { picker: PickerType; format: string }> = {
  datetimerange: { picker: 'datetimerange', format: 'YYYY-MM-DD HH:mm:ss' },
  daterange: { picker: 'daterange', format: 'YYYY-MM-DD' },
  daterange2: { picker: 'daterange', format: 'YYYYMMDD' },
  monthrange: { picker: 'monthrange', format: 'YYYYMM' },
  monthrange2: { picker: 'monthrange', format: 'YYYY-MM' }
}
const dateTypeConfig = computed(() => {
  const dateType = optionsSetup.value.dateType
  return Object.prototype.hasOwnProperty.call(DATE_TYPES, dateType)
    ? DATE_TYPES[dateType]
    : DATE_TYPES.datetimerange
})
const pickerType = computed(() => dateTypeConfig.value.picker)
const valueFormat = computed(() => dateTypeConfig.value.format)

/** 切换日期类型后，已选的值是旧格式，清掉（不发送联动，同清空） */
watch(
  () => optionsSetup.value.dateType,
  () => {
    timeValue.value = ''
    lastValue = ''
  }
)

/** 选择器输出的文本转成日期：YYYYMMDD、YYYYMM 先补上分隔符，其余格式 dayjs 可直接解析；无法解析时为 undefined */
function parseOutput(text: unknown): Dayjs | undefined {
  if (typeof text !== 'string' || !text) {
    return undefined
  }
  const normalized = /^\d{8}$/.test(text)
    ? `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6)}`
    : /^\d{6}$/.test(text)
      ? `${text.slice(0, 4)}-${text.slice(4)}`
      : text
  const date = dayjs(normalized)
  return date.isValid() ? date : undefined
}

/** 起止时间是否可以发送：两端都能解析、开始不晚于结束、都在可选范围内（月份手输等不经过 disabled-date 的入口） */
function isValidRange(value: unknown) {
  if (!Array.isArray(value) || value.length !== 2) {
    return false
  }
  const start = parseOutput(value[0])
  const end = parseOutput(value[1])
  return !!start && !!end && !start.isAfter(end) && !isOutOfRange(start) && !isOutOfRange(end)
}

/**
 * 选好起止时间后向联动目标发送 {startTime, endTime}；清空时（值为 null）不发送。
 * 配置了可选范围时，起止时间不合法或超出范围的提示并恢复成上一次的值，不发送；没有配置时不校验
 */
function change(event) {
  if (!event) {
    lastValue = ''
    return
  }
  if (hasRange.value && !isValidRange(event)) {
    message.warning('所选时间超出可选范围')
    timeValue.value = lastValue
    return
  }
  lastValue = event
  emitLinkage({ startTime: event[0], endTime: event[1] }) // 联动-源组件逻辑
}

/** 初始化 */
onMounted(() => {
  registerLinkageTarget() // 联动-目标组件逻辑
})
</script>

<template>
  <el-date-picker
    :key="pickerKey"
    :style="styleObj"
    v-model="timeValue"
    :value-format="valueFormat"
    :shortcuts="shortcutOptions"
    :disabled-date="disabledDate"
    :type="pickerType"
    @change="change"
  />
</template>

<!-- 日期范围控件的起止输入框需保持白底深色字，背景色设置只作用在外层容器上；
     Element Plus 的输入框默认透明，设了半透明背景后文字几乎看不清。
     日期控件根节点拿不到本组件的 scoped 标记，所以这里用不带 scoped 的样式，并限定在设计器/查看器根类之下 -->
<style lang="scss">
.aj-dashboard-designer,
.aj-dashboard-viewer {
  .el-date-editor.el-range-editor .el-range-input {
    color: #606266;
    background-color: #fff;
  }

  .el-date-editor.el-range-editor .el-range-separator {
    color: #303133;
  }
}
</style>
