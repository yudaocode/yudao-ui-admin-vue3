<!--
 * @Author: qianlishi qianlishi@anji-plus.com
 * @Date: 2023-03-06 15:38:10
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-04-20 13:54:57
-->
<template>
  <el-date-picker
    :style="styleObj"
    v-model="timeValue"
    :value-format="valueFormat"
    :shortcuts="shortcuts"
    :type="dateType"
    @change="change"
  />
</template>
<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V1 改成 <script setup>，拆分 value 和联动走共用的 support/useWidget.ts；快捷选项、日期类型、值格式和联动载荷 {startTime, endTime} 不变
// TODO @AI：uncoss
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/designer/support/useWidget'
import dayjs from 'dayjs'

defineOptions({ name: 'WidgetFormTime' })

const props = defineProps(widgetProps)
const { optionsSetup, optionsStyle, emitLinkage, registerLinkageTarget } = useWidget(props)

const timeValue = ref('')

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

const styleObj = computed(() => ({
  position: props.ispreview ? 'absolute' : 'static',
  width: optionsStyle.value.width + 'px',
  height: optionsStyle.value.height + 'px',
  left: optionsStyle.value.left + 'px',
  top: optionsStyle.value.top + 'px',
  background: optionsSetup.value.select_background
}))

const dateType = computed(() => optionsSetup.value.dateType || 'datetimerange')
const valueFormat = computed(() =>
  dateType.value === 'daterange' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'
)

/** 选好起止时间后向联动目标发送 {startTime, endTime} */
const change = (event) => {
  emitLinkage({ startTime: event[0], endTime: event[1] }) // 联动-源组件逻辑
}

onMounted(() => {
  registerLinkageTarget() // 联动-目标组件逻辑
})
</script>
<!-- 与源一致：Element UI 的日期范围控件里，起止两个输入框是白底深色字，背景色设置只作用在外层容器上；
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
<style scoped lang="scss">
.el-select {
  height: 100%;

  .el-input {
    height: 100%;

    .el-input__inner {
      height: 100%;
      color: inherit;
      background: inherit;

      &::placeholder {
        color: inherit;
      }
    }
  }
}
</style>
