/**
 * 大屏组件的渲染注册表：设计器画布的 designer/components/WidgetShell.vue 和预览、分享用的 viewer/WidgetView.vue 共用这一份。
 * 键名沿用两个壳原来 components 里的写法，<component :is="type"> 仍由 Vue 按原样、转驼峰、转驼峰后首字母大写三种写法匹配保存的 type，
 * 所以 widget-text、widgetLineMap、WidgetPieNightingaleRoseArea 这些已保存的写法不受影响；匹配不到的 type 照旧当未知元素渲染。
 * 新增组件：这里加一行导入和注册，组件配置仍在 designer/tools/widgetDefinitions.ts。
 */
import type { Component } from 'vue'
import widgetHref from './texts/widgetHref.vue'
import widgetText from './texts/widgetText.vue'
import widgetButton from './form/widgetButton.vue'
import WidgetMarquee from './texts/widgetMarquee.vue'
import widgetTime from './texts/widgetTime.vue'
import widgetImage from './texts/widgetImage.vue'
import widgetSlider from './texts/widgetSlider.vue'
import widgetVideo from './texts/widgetVideo.vue'
import widgetVideoMonitor from './texts/widgetVideoMonitor.vue'
import WidgetIframe from './texts/widgetIframe.vue'
import widgetCalendar from './texts/widgetCalendar.vue'
import widgetNotification from './texts/widgetNotification.vue'
import widgetFlipNumber from './texts/widgetFlipNumber.vue'
import widgetQrcode from './texts/widgetQrcode.vue'
import widgetBarchart from './bar/widgetBarchart.vue'
import widgetScatter from './scatter/widgetScatter.vue'
import widgetGradientColorBarchart from './bar/widgetGradientColorBarchart.vue'
import widgetLinechart from './line/widgetLinechart.vue'
import widgetBarlinechart from './barline/widgetBarlinechart.vue'
import WidgetPiechart from './pie/widgetPiechart.vue'
import WidgetFunnel from './funnel/widgetFunnel.vue'
import WidgetGauge from './percent/widgetGauge.vue'
import WidgetPieNightingaleRoseArea from './pie/widgetPieNightingaleRose.vue'
import widgetTable from './texts/widgetTable.vue'
import widgetLineMap from './map/widgetLineMap.vue'
import widgetPiePercentageChart from './percent/widgetPiePercentageChart.vue'
import widgetAirBubbleMap from './map/widgetAirBubbleMap.vue'
import widgetBarStackChart from './bar/widgetBarStackChart.vue'
import widgetLineStackChart from './line/widgetLineStackChart.vue'
import widgetBarCompareChart from './bar/widgetBarCompareChart.vue'
import widgetLineCompareChart from './line/widgetLineCompareChart.vue'
import widgetDecoratePieChart from './styleWidget/widgetDecoratePieChart.vue'
import widgetMoreBarLineChart from './barline/widgetMoreBarLineChart.vue'
import widgetWordCloud from './wordcloud/widgetWordCloud.vue'
import widgetHeatmap from './heatmap/widgetHeatmap.vue'
import widgetRadar from './radar/widgetRadar.vue'
import widgetBarLineStackChart from './barline/widgetBarLineStackChart.vue'
import widgetSelect from './form/widgetSelect.vue'
import widgetInput from './form/widgetInput.vue'
import widgetFormTime from './form/widgetFormTime.vue'
import widgetScaleVertical from './scale/widgetScaleVertical.vue'
import widgetScaleHorizontal from './scale/widgetScaleHorizontal.vue'
import widgetBarDoubleYaxisChart from './bar/widgetBarDoubleYaxisChart.vue'
import widgetBorder from './styleWidget/widgetBorder.vue'
import widgetDecorateFlowLine from './styleWidget/widgetDecorateFlowLine.vue'
import widgetDecoration from './styleWidget/widgetDecoration.vue'
import widgetBarMap from './map/widgetBarMap.vue'
import widgetChinaMap from './map/widgetChinaMap.vue'
import widgetGlobalMap from './map/widgetGlobalMap.vue'
import widgetBarStackMoreShowChart from './bar/widgetBarStackMoreShowChart.vue'
import widgetBarLineSingleChart from './barline/widgetBarLineSingleChart.vue'
import widgetSankey from './flow/widgetSankey.vue'
import widgetTreemap from './flow/widgetTreemap.vue'
import widgetShape from './styleWidget/widgetShape.vue'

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
  widgetShape
} satisfies Record<string, Component>
