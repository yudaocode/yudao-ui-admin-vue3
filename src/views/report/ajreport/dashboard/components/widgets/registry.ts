/**
 * 大屏组件的渲染注册表：设计器画布的 designer/modules/widget-shell.vue 和预览、分享用的 viewer/modules/widget-view.vue 共用这一份。
 * 键名沿用两个壳原来 components 里的写法，<component :is="type"> 仍由 Vue 按原样、转驼峰、转驼峰后首字母大写三种写法匹配保存的 type，
 * 所以 widget-text、widgetLineMap、WidgetPieNightingaleRoseArea 这些已保存的写法不受影响；匹配不到的 type 照旧当未知元素渲染。
 * 新增组件：这里加一行导入和注册，组件配置仍在 designer/tools/widget-definitions.ts。
 * 统计图族与旭日图、树图按需加载（defineAsyncComponent）：各自注册的 ECharts 图型（关系图、箱线、K 线、日历、主题河流等）
 * 随组件拆成独立的块，没有用到这些图的大屏不下载
 */
import type { Component } from 'vue'

import { defineAsyncComponent } from 'vue'

import widgetHref from './texts/widget-href.vue'
import widgetText from './texts/widget-text.vue'
import widgetButton from './form/widget-button.vue'
import WidgetMarquee from './texts/widget-marquee.vue'
import widgetTime from './texts/widget-time.vue'
import widgetImage from './texts/widget-image.vue'
import widgetSlider from './texts/widget-slider.vue'
import widgetVideo from './texts/widget-video.vue'
import widgetVideoMonitor from './texts/widget-video-monitor.vue'
import WidgetIframe from './texts/widget-iframe.vue'
import widgetCalendar from './texts/widget-calendar.vue'
import widgetNotification from './texts/widget-notification.vue'
import widgetFlipNumber from './texts/widget-flip-number.vue'
import widgetQrcode from './texts/widget-qrcode.vue'
import widgetBarcode from './texts/widget-barcode.vue'
import widgetBarchart from './bar/widget-barchart.vue'
import widgetScatter from './scatter/widget-scatter.vue'
import widgetGradientColorBarchart from './bar/widget-gradient-color-barchart.vue'
import widgetLinechart from './line/widget-linechart.vue'
import widgetBarlinechart from './barline/widget-barlinechart.vue'
import WidgetPiechart from './pie/widget-piechart.vue'
import WidgetFunnel from './funnel/widget-funnel.vue'
import WidgetGauge from './percent/widget-gauge.vue'
import WidgetPieNightingaleRoseArea from './pie/widget-pie-nightingale-rose.vue'
import widgetTable from './texts/widget-table.vue'
import widgetLineMap from './map/widget-line-map.vue'
import widgetPiePercentageChart from './percent/widget-pie-percentage-chart.vue'
import widgetAirBubbleMap from './map/widget-air-bubble-map.vue'
import widgetBarStackChart from './bar/widget-bar-stack-chart.vue'
import widgetLineStackChart from './line/widget-line-stack-chart.vue'
import widgetBarCompareChart from './bar/widget-bar-compare-chart.vue'
import widgetLineCompareChart from './line/widget-line-compare-chart.vue'
import widgetDecoratePieChart from './style-widget/widget-decorate-pie-chart.vue'
import widgetMoreBarLineChart from './barline/widget-more-bar-line-chart.vue'
import widgetWordCloud from './wordcloud/widget-word-cloud.vue'
import widgetHeatmap from './heatmap/widget-heatmap.vue'
import widgetRadar from './radar/widget-radar.vue'
import widgetBarLineStackChart from './barline/widget-bar-line-stack-chart.vue'
import widgetSelect from './form/widget-select.vue'
import widgetInput from './form/widget-input.vue'
import widgetFormTime from './form/widget-form-time.vue'
import widgetScaleVertical from './scale/widget-scale-vertical.vue'
import widgetScaleHorizontal from './scale/widget-scale-horizontal.vue'
import widgetBarDoubleYaxisChart from './bar/widget-bar-double-yaxis-chart.vue'
import widgetBorder from './style-widget/widget-border.vue'
import widgetDecorateFlowLine from './style-widget/widget-decorate-flow-line.vue'
import widgetDecoration from './style-widget/widget-decoration.vue'
import widgetBarMap from './map/widget-bar-map.vue'
import widgetChinaMap from './map/widget-china-map.vue'
import widgetGlobalMap from './map/widget-global-map.vue'
import widgetBarStackMoreShowChart from './bar/widget-bar-stack-more-show-chart.vue'
import widgetBarLineSingleChart from './barline/widget-bar-line-single-chart.vue'
import widgetSankey from './flow/widget-sankey.vue'
import widgetTreemap from './flow/widget-treemap.vue'
import widgetShape from './style-widget/widget-shape.vue'

const widgetSunburst = defineAsyncComponent(() => import('./flow/widget-sunburst.vue'))
const widgetTree = defineAsyncComponent(() => import('./flow/widget-tree.vue'))
const widgetWaterfall = defineAsyncComponent(() => import('./stat/widget-waterfall.vue'))
const widgetGraph = defineAsyncComponent(() => import('./stat/widget-graph.vue'))
const widgetBoxplot = defineAsyncComponent(() => import('./stat/widget-boxplot.vue'))
const widgetCandlestick = defineAsyncComponent(() => import('./stat/widget-candlestick.vue'))
const widgetCalendarHeatmap = defineAsyncComponent(
  () => import('./stat/widget-calendar-heatmap.vue')
)
const widgetParallel = defineAsyncComponent(() => import('./stat/widget-parallel.vue'))
const widgetThemeRiver = defineAsyncComponent(() => import('./stat/widget-theme-river.vue'))
const widgetPolarBar = defineAsyncComponent(() => import('./stat/widget-polar-bar.vue'))

export default {
  widgetHref,
  widgetText,
  widgetButton,
  widgetBorder,
  widgetDecorateFlowLine,
  widgetDecoration,
  WidgetMarquee,
  widgetTime,
  widgetImage,
  widgetSlider,
  widgetVideo,
  widgetVideoMonitor,
  WidgetIframe,
  widgetCalendar,
  widgetNotification,
  widgetFlipNumber,
  widgetQrcode,
  widgetBarcode,
  widgetBarchart,
  widgetGradientColorBarchart,
  widgetLinechart,
  widgetBarlinechart,
  WidgetPiechart,
  WidgetFunnel,
  WidgetGauge,
  WidgetPieNightingaleRoseArea,
  widgetTable,
  widgetLineMap,
  widgetPiePercentageChart,
  widgetAirBubbleMap,
  widgetBarStackChart,
  widgetLineStackChart,
  widgetBarCompareChart,
  widgetLineCompareChart,
  widgetDecoratePieChart,
  widgetMoreBarLineChart,
  widgetWordCloud,
  widgetHeatmap,
  widgetRadar,
  widgetBarLineStackChart,
  widgetScaleVertical,
  widgetScaleHorizontal,
  widgetSelect,
  widgetInput,
  widgetFormTime,
  widgetBarDoubleYaxisChart,
  widgetBarMap,
  widgetChinaMap,
  widgetGlobalMap,
  widgetScatter,
  widgetBarStackMoreShowChart,
  widgetBarLineSingleChart,
  widgetSankey,
  widgetTreemap,
  widgetShape,
  widgetSunburst,
  widgetTree,
  widgetWaterfall,
  widgetGraph,
  widgetBoxplot,
  widgetCandlestick,
  widgetCalendarHeatmap,
  widgetParallel,
  widgetThemeRiver,
  widgetPolarBar
} satisfies Record<string, Component>
