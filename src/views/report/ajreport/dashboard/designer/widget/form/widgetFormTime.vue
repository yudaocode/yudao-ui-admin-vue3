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
    @[eventChange]="change"
  />
</template>
<script>
// TODO @AI：优化代码；
// TODO @AI：uncoss
import {
  originWidgetLinkageLogic,
  targetWidgetLinkageLogic
} from '@/views/report/ajreport/dashboard/designer/linkageLogic'
import { designerStore } from '@/views/report/ajreport/dashboard/designer/support/store'
import dayjs from 'dayjs'

export default {
  name: 'WidgetFormTime',
  props: {
    value: Object,
    ispreview: Boolean,
    widgetIndex: {
      type: Number,
      default: 0
    }
  },
  data() {
    return {
      timeValue: '',
      optionsStyle: {},
      optionsData: {},
      optionsSetup: {},
      // 日期时间快捷选项（Element Plus：shortcuts，value 返回 [start, end]）
      shortcuts: [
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
          value: () => [
            dayjs().subtract(6, 'day').startOf('day').toDate(),
            dayjs().endOf('day').toDate()
          ]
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
      // disabledDate(time){
      //   return time.getTime() > Date.now()
      // }
    }
  },
  computed: {
    styleObj() {
      return {
        position: this.ispreview ? 'absolute' : 'static',
        width: this.optionsStyle.width + 'px',
        height: this.optionsStyle.height + 'px',
        left: this.optionsStyle.left + 'px',
        top: this.optionsStyle.top + 'px',
        background: this.optionsSetup.select_background
      }
    },
    eventChange() {
      return 'change'
    },
    dateType() {
      return this.optionsSetup.dateType || 'datetimerange'
    },
    valueFormat() {
      return this.dateType === 'daterange' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'
    },
    allComponentLinkage() {
      return designerStore.state.designer.allComponentLinkage
    }
  },
  watch: {
    value: {
      handler(val) {
        this.optionsSetup = val.setup
        this.optionsData = val.data
        this.optionsStyle = val.position
      },
      deep: true
    }
  },
  mounted() {
    this.optionsSetup = this.value.setup
    this.optionsData = this.value.data
    this.optionsStyle = this.value.position

    targetWidgetLinkageLogic(this) // 联动-目标组件逻辑
  },
  methods: {
    change(event) {
      const formTimeData = {}
      formTimeData['startTime'] = event[0] //startTime
      formTimeData['endTime'] = event[1] //endTime
      originWidgetLinkageLogic(this, true, {
        currentData: formTimeData
      }) // 联动-源组件逻辑
    }
  }
}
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
