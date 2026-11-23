<template>
  <div :style="styleObj">
    <Echart ref="myVChart" class="echarts" :options="options" height="100%" theme="default" not-merge="auto" />
  </div>
</template>

<script>
// TODO @AI：优化代码；
// TODO @AI：uncoss
import { Echart } from '@/components/Echart'
import { designerStore } from '@/views/report/ajreport/dashboard/designer/support/store'
import widgetMixin from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'
import { targetWidgetLinkageLogic } from '@/views/report/ajreport/dashboard/designer/linkageLogic'

export default {
  name: 'WidgetFunnel',
  components: { Echart },
  mixins: [widgetMixin],
  props: {
    value: Object,
    ispreview: Boolean
  },
  data() {
    return {
      options: {
        color: [],
        title: {
          text: '',
          textStyle: {
            color: '#fff'
          }
        },
        tooltip: {
          trigger: 'item',
          formatter: '{a} <br/>{b} : {c}'
        },
        legend: {
          x: 'center',
          y: '92%',
          textStyle: {
            color: '#fff'
          }
        },
        series: [
          {
            name: '',
            type: 'funnel',
            left: 'center',
            width: '80%',
            //maxSize: '80%',
            sort: 'descending',
            label: {
              normal: {
                show: true,
                position: 'inside',
                formatter: '{c}',
                textStyle: {
                  color: '#fff',
                  fontSize: 14
                }
              },
              emphasis: {
                position: 'inside',
                formatter: '{b}: {c}'
              }
            },
            itemStyle: {
              normal: {
                opacity: 0.8,
                borderColor: 'rgba(12, 13, 43, .9)',
                borderWidth: 1,
                shadowBlur: 4,
                shadowOffsetX: 0,
                shadowOffsetY: 0,
                shadowColor: 'rgba(0, 0, 0, .6)'
              }
            },
            data: []
          }
        ]
      },
      optionsStyle: {}, // 样式
      optionsData: {}, // 数据
      optionsCollapse: {}, // 图标属性
      optionsSetup: {},
      flagInter: null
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
        background: this.optionsSetup.background
      }
    },
    allComponentLinkage() {
      return designerStore.state.designer.allComponentLinkage
    }
  },
  watch: {
    value: {
      handler(val) {
        this.optionsStyle = val.position
        this.optionsData = val.data
        this.optionsCollapse = val.collapse
        this.optionsSetup = val.setup
        this.editorOptions()
      },
      deep: true
    }
  },
  created() {
    this.optionsStyle = this.value.position
    this.optionsData = this.value.data
    this.optionsCollapse = this.value.collapse
    this.optionsSetup = this.value.setup
    this.editorOptions()
    targetWidgetLinkageLogic(this) // 联动-目标组件逻辑
  },
  beforeUnmount() {
    clearInterval(this.flagInter) // 卸载时清理定时刷新
  },
  methods: {
    // 修改图标options属性
    editorOptions() {
      this.setEnding()
      this.setOptionsText()
      this.setOptionsTitle()
      this.setOptionsTooltip()
      this.setOptionsLegend()
      this.setOptionsColor()
      this.setOptionsData()
    },
    // 翻转
    setEnding() {
      const optionsSetup = this.optionsSetup
      const series = this.options.series
      if (optionsSetup.ending) {
        series[0].sort = 'ascending'
      } else {
        series[0].sort = 'descending'
      }
    },
    // 数值设置
    setOptionsText() {
      const optionsSetup = this.optionsSetup
      const normal = {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
        textStyle: {
          color: optionsSetup.fontColor,
          fontSize: optionsSetup.fontSize,
          fontWeight: optionsSetup.fontWeight,
          fontStyle: optionsSetup.fontStyle,
          fontFamily: optionsSetup.fontFamily
        }
      }
      this.options.series[0].label['normal'] = normal
    },
    // 标题修改
    setOptionsTitle() {
      const optionsSetup = this.optionsSetup
      const title = {
        text: optionsSetup.text,
        show: optionsSetup.isShowTitle,
        left: optionsSetup.titleLeft,
        top: optionsSetup.titleTop + '%',
        itemGap: optionsSetup.titleItemGap,
        textStyle: {
          color: optionsSetup.textColor,
          fontSize: optionsSetup.textFontSize,
          fontWeight: optionsSetup.textFontWeight,
          fontStyle: optionsSetup.textFontStyle,
          fontFamily: optionsSetup.textFontFamily
        },
        subtext: optionsSetup.subtext,
        subtextStyle: {
          color: optionsSetup.subtextColor,
          fontWeight: optionsSetup.subtextFontWeight,
          fontSize: optionsSetup.subtextFontSize,
          fontStyle: optionsSetup.subtextFontStyle,
          fontFamily: optionsSetup.subtextFontFamily
        }
      }
      this.options.title = title
    },
    // 提示语设置 tooltip
    setOptionsTooltip() {
      const optionsSetup = this.optionsSetup
      const tooltip = {
        trigger: 'item',
        show: optionsSetup.isShowTooltip,
        backgroundColor: optionsSetup.tooltipBackgroundColor,
        borderColor: optionsSetup.tooltipBorderColor,
        borderWidth: optionsSetup.tooltipBorderWidth,
        textStyle: {
          color: optionsSetup.tooltipColor,
          fontSize: optionsSetup.tooltipFontSize,
          fontWeight: optionsSetup.tooltipFontWeight,
          fontStyle: optionsSetup.tooltipFontStyle,
          fontFamily: optionsSetup.tooltipFontFamily
        }
      }
      this.options.tooltip = tooltip
    },
    // 图例操作 legend
    setOptionsLegend() {
      const optionsSetup = this.optionsSetup
      const legend = {
        show: optionsSetup.isShowLegend,
        left: optionsSetup.lateralPosition,
        //right: optionsSetup.lateralPosition,
        // 没保存纵向位置时放顶部（配置项默认值）；ECharts 6 默认主题会把图例放到底部压住图形
        top: optionsSetup.longitudinalPosition || 'top',
        //bottom: optionsSetup.longitudinalPosition,
        orient: optionsSetup.layoutFront,
        textStyle: {
          color: optionsSetup.legendColor,
          fontSize: optionsSetup.legendFontSize,
          fontWeight: optionsSetup.legendFontWeight,
          fontStyle: optionsSetup.legendFontStyle,
          fontFamily: optionsSetup.legendFontFamily
        },
        itemHeight: optionsSetup.legendHeight,
        itemWidth: optionsSetup.legendWidth
      }
      this.options.legend = legend
    },
    // 图例颜色修改
    setOptionsColor() {
      const optionsSetup = this.optionsSetup
      const customColor = optionsSetup.customColor
      if (!customColor) return
      const arrColor = []
      for (let i = 0; i < customColor.length; i++) {
        arrColor.push(customColor[i].color)
      }
      this.options.color = arrColor
      this.options = Object.assign({}, this.options)
    },
    setOptionsData(e, paramsConfig) {
      const optionsData = this.optionsData // 数据类型 静态 or 动态
      // 联动接收者逻辑开始
      optionsData.dynamicData = optionsData.dynamicData || {} // 兼容 dynamicData undefined
      const myDynamicData = optionsData.dynamicData
      clearInterval(this.flagInter) // 不管咋，先干掉上一次的定时任务，避免多跑
      if (
        e &&
        optionsData.dataType !== 'staticData' &&
        Object.keys(myDynamicData.contextData).length
      ) {
        const keyArr = Object.keys(myDynamicData.contextData)
        paramsConfig.forEach((conf) => {
          if (keyArr.includes(conf.targetKey)) {
            myDynamicData.contextData[conf.targetKey] = e[conf.originKey]
          }
        })
      }
      // 联动接收者逻辑结束
      optionsData.dataType == 'staticData'
        ? this.staticDataFn(optionsData.staticData)
        : this.dynamicDataFn(optionsData.dynamicData, optionsData.refreshTime)
    },
    staticDataFn(val) {
      const staticData = typeof val == 'string' ? JSON.parse(val) : val
      for (const key in this.options.series) {
        if (this.options.series[key].type == 'funnel') {
          this.options.series[key].data = staticData
        }
      }
    },
    dynamicDataFn(val, refreshTime) {
      if (!val) return
      if (this.ispreview) {
        this.getEchartData(val)
        this.flagInter = setInterval(() => {
          this.getEchartData(val)
        }, refreshTime)
      } else {
        this.getEchartData(val)
      }
    },
    getEchartData(val) {
      const data = this.queryEchartsData(val)
      data.then((res) => {
        this.renderingFn(res)
      })
    },
    renderingFn(val) {
      for (const key in this.options.series) {
        if (this.options.series[key].type == 'funnel') {
          this.options.series[key].data = val
        }
      }
    }
  }
}
</script>

<style scoped lang="scss">
.echarts {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
