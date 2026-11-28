/*
 * @Descripttion: json 入口文件
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:46:46
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-04-19 09:22:37
 */

import type { WidgetTool } from './types'
import { widgetText } from './configure/texts/widget-text'
import { widgetMarquee } from './configure/texts/widget-marquee'
import { widgetHref } from './configure/texts/widget-href'
import { widgetTime } from './configure/texts/widget-time'
import { widgetImage } from './configure/texts/widget-image'
import { widgetButton } from './configure/form/widget-button'
import { widgetSliders } from './configure/texts/widget-slider'
import { widgetVideo } from './configure/texts/widget-video'
import { widgetVideoMonitor } from './configure/texts/widget-videoMonitor'
import { widgetTable } from './configure/texts/widget-table'
import { widgetIframe } from './configure/texts/widget-iframe'
import { widgetCalendar } from './configure/texts/widget-calendar'
import { widgetNotification } from './configure/texts/widget-notification'
import { widgetFlipNumber } from './configure/texts/widget-flip-number'
import { widgetQrcode } from './configure/texts/widget-qrcode'
import { widgetBarcode } from './configure/texts/widget-barcode'
import { widgetBarchart } from './configure/barCharts/widget-barchart'
import { widgetGradientBarchart } from './configure/barCharts/widget-gradient-barchart'
import { widgetLinechart } from './configure/lineCharts/widget-linechart'
import { widgetBarlinechart } from './configure/barlineCharts/widget-barlinechart'
import { widgetPiechart } from './configure/pieCharts/widget-piechart'
import { widgetFunnel } from './configure/funnelCharts/widget-funnel'
import { widgetGauge } from './configure/percentCharts/widget-gauge'
import { widgetLineMap } from './configure/mapCharts/widget-line-map'
import { widgetPieNightingale } from './configure/pieCharts/widget-pie-nightingale'
import { widgetPiePercentage } from './configure/percentCharts/widget-pie-percentage'
import { widgetAirbubbleMap } from './configure/mapCharts/widget-airbubble-map'
import { widgetBarStack } from './configure/barCharts/widget-bar-stack'
import { widgetLineStack } from './configure/lineCharts/widget-line-stack'
import { widgetBarCompare } from './configure/barCharts/widget-bar-compare'
import { widgetLineCompare } from './configure/lineCharts/widget-line-compare'
import { widgetDecoratePie } from './configure/styleWidget/widget-decorate-pie'
import { widgetMoreBarLine } from './configure/barlineCharts/widget-more-bar-line'
import { widgetWordCloud } from './configure/wordcloudCharts/widget-word-cloud'
import { widgetHeatmap } from './configure/heatmap/widget-heatmap'
import { widgetRadar } from './configure/radarCharts/widget-radar'
import { widgetBarLineStack } from './configure/barlineCharts/widget-bar-line-stack'
import { widgetSelect } from './configure/form/widget-select'
import { widgetInput } from './configure/form/widget-input'
import { widgetFormTime } from './configure/form/widget-form-time'
import { widgetScaleVertical } from './configure/scaleCharts/widget-scale-vertical'
import { widgetScaleHorizontal } from './configure/scaleCharts/widget-scale-horizontal'
import { widgetScatter } from './configure/scatterCharts/widget-scatter'
import { widgetBarDoubleYaxis } from './configure/barCharts/widget-bar-double-yaxis-chart'
import { widgetBorder } from './configure/styleWidget/widget-border'
import { widgetDecorateFlowLine } from './configure/styleWidget/widget-decorate-flow-line'
import { widgetDecoration } from './configure/styleWidget/widget-decoration'
import { widgetBarMap } from './configure/mapCharts/widget-bar-map'
import { widgetChinaMap } from './configure/mapCharts/widget-china-map'
import { widgetGlobalMap } from './configure/mapCharts/widget-global-map'
import { widgetBarStackMoreShow } from './configure/barCharts/widget-bar-stack-more-show'
import { widgetBarLineSingle } from './configure/barlineCharts/widget-bar-line-single-chart'
import { widgetSankey } from './configure/flowCharts/widget-sankey'
import { widgetTreemap } from './configure/flowCharts/widget-treemap'
import { widgetShape } from './configure/styleWidget/widget-shape'
import { widgetSunburst } from './configure/flowCharts/widget-sunburst'
import { widgetTree } from './configure/flowCharts/widget-tree'
import { widgetWaterfall } from './configure/statCharts/widget-waterfall'
import { widgetGraph } from './configure/statCharts/widget-graph'
import { widgetBoxplot } from './configure/statCharts/widget-boxplot'
import { widgetCandlestick } from './configure/statCharts/widget-candlestick'
import { widgetCalendarHeatmap } from './configure/statCharts/widget-calendar-heatmap'
import { widgetParallel } from './configure/statCharts/widget-parallel'
import { widgetThemeRiver } from './configure/statCharts/widget-theme-river'
import { widgetPolarBar } from './configure/statCharts/widget-polar-bar'
import { entranceGroup } from '@/views/report/ajreport/dashboard/components/core/widgets/entrance'

/** 全部组件定义，顺序即工具栏分组与组内的顺序 */
export const widgetDefinitions: WidgetTool[] = [
  // type=html类型的组件
  widgetText,
  widgetBorder,
  widgetDecorateFlowLine,
  widgetDecoration,
  widgetMarquee,
  widgetHref,
  widgetTime,
  widgetImage,
  widgetButton,
  widgetSliders,
  widgetVideo,
  widgetVideoMonitor,
  widgetTable,
  widgetIframe,
  widgetCalendar,
  widgetNotification,
  widgetFlipNumber,
  widgetQrcode,
  widgetBarcode,
  widgetBarchart,
  widgetGradientBarchart,
  widgetLinechart,
  widgetBarlinechart,
  widgetPiechart,
  widgetFunnel,
  widgetGauge,
  widgetLineMap,
  widgetPieNightingale,
  widgetPiePercentage,
  widgetAirbubbleMap,
  widgetBarStack,
  widgetLineStack,
  widgetBarCompare,
  widgetLineCompare,
  widgetDecoratePie,
  widgetMoreBarLine,
  widgetWordCloud,
  widgetHeatmap,
  widgetRadar,
  widgetBarLineStack,
  widgetScaleVertical,
  widgetScaleHorizontal,
  widgetScatter,
  widgetSelect,
  widgetInput,
  widgetFormTime,
  widgetBarDoubleYaxis,
  widgetBarMap,
  widgetChinaMap,
  widgetGlobalMap,
  widgetBarStackMoreShow,
  widgetBarLineSingle,
  widgetSankey,
  widgetTreemap,
  widgetSunburst,
  widgetTree,
  widgetShape,
  // 统计图族（工具栏「统计图」分组）
  widgetWaterfall,
  widgetGraph,
  widgetBoxplot,
  widgetCandlestick,
  widgetCalendarHeatmap,
  widgetParallel,
  widgetThemeRiver,
  widgetPolarBar
]

/**
 * 每个组件都追加「入场动画」分组（见 core/widgets/entrance.ts）：放进配置末尾的折叠分组里，没有折叠分组的组件新建一个。
 * 缺省为无动画，旧大屏加载、保存后仍与原来相同
 */
const hasEntranceGroup = (groups: unknown[]) =>
  groups.some((group) => (group as { name?: string })?.name === '入场动画')
widgetDefinitions.forEach((tool) => {
  const setup = tool.options.setup
  // 多个组件定义共用同一份配置数组时只加一次
  if (setup.some((item) => Array.isArray(item) && hasEntranceGroup(item))) return
  const last = setup[setup.length - 1]
  if (Array.isArray(last)) {
    last.push(entranceGroup())
  } else {
    setup.push([entranceGroup()])
  }
})
