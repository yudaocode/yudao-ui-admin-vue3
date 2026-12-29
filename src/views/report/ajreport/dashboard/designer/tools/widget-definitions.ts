/*
 * @Descripttion: json 入口文件
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:46:46
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-04-19 09:22:37
 */

import type { WidgetTool } from './types'

import { entranceGroup } from '@/views/report/ajreport/dashboard/components/core/widgets/entrance'

import { widgetText } from './configure/texts/widget-text'
import { widgetMarquee } from './configure/texts/widget-marquee'
import { widgetHref } from './configure/texts/widget-href'
import { widgetTime } from './configure/texts/widget-time'
import { widgetImage } from './configure/texts/widget-image'
import { widgetButton } from './configure/form/widget-button'
import { widgetSliders } from './configure/texts/widget-slider'
import { widgetVideo } from './configure/texts/widget-video'
import { widgetVideoMonitor } from './configure/texts/widget-video-monitor'
import { widgetTable } from './configure/texts/widget-table'
import { widgetIframe } from './configure/texts/widget-iframe'
import { widgetCalendar } from './configure/texts/widget-calendar'
import { widgetNotification } from './configure/texts/widget-notification'
import { widgetFlipNumber } from './configure/texts/widget-flip-number'
import { widgetQrcode } from './configure/texts/widget-qrcode'
import { widgetBarcode } from './configure/texts/widget-barcode'
import { widgetBarchart } from './configure/bar-charts/widget-barchart'
import { widgetGradientBarchart } from './configure/bar-charts/widget-gradient-barchart'
import { widgetLinechart } from './configure/line-charts/widget-linechart'
import { widgetBarlinechart } from './configure/barline-charts/widget-barlinechart'
import { widgetPiechart } from './configure/pie-charts/widget-piechart'
import { widgetFunnel } from './configure/funnel-charts/widget-funnel'
import { widgetGauge } from './configure/percent-charts/widget-gauge'
import { widgetLineMap } from './configure/map-charts/widget-line-map'
import { widgetPieNightingale } from './configure/pie-charts/widget-pie-nightingale'
import { widgetPiePercentage } from './configure/percent-charts/widget-pie-percentage'
import { widgetAirbubbleMap } from './configure/map-charts/widget-airbubble-map'
import { widgetBarStack } from './configure/bar-charts/widget-bar-stack'
import { widgetLineStack } from './configure/line-charts/widget-line-stack'
import { widgetBarCompare } from './configure/bar-charts/widget-bar-compare'
import { widgetLineCompare } from './configure/line-charts/widget-line-compare'
import { widgetDecoratePie } from './configure/style-widget/widget-decorate-pie'
import { widgetMoreBarLine } from './configure/barline-charts/widget-more-bar-line'
import { widgetWordCloud } from './configure/wordcloud-charts/widget-word-cloud'
import { widgetHeatmap } from './configure/heatmap/widget-heatmap'
import { widgetRadar } from './configure/radar-charts/widget-radar'
import { widgetBarLineStack } from './configure/barline-charts/widget-bar-line-stack'
import { widgetSelect } from './configure/form/widget-select'
import { widgetInput } from './configure/form/widget-input'
import { widgetFormTime } from './configure/form/widget-form-time'
import { widgetScaleVertical } from './configure/scale-charts/widget-scale-vertical'
import { widgetScaleHorizontal } from './configure/scale-charts/widget-scale-horizontal'
import { widgetScatter } from './configure/scatter-charts/widget-scatter'
import { widgetBarDoubleYaxis } from './configure/bar-charts/widget-bar-double-yaxis-chart'
import { widgetBorder } from './configure/style-widget/widget-border'
import { widgetDecorateFlowLine } from './configure/style-widget/widget-decorate-flow-line'
import { widgetDecoration } from './configure/style-widget/widget-decoration'
import { widgetBarMap } from './configure/map-charts/widget-bar-map'
import { widgetChinaMap } from './configure/map-charts/widget-china-map'
import { widgetGlobalMap } from './configure/map-charts/widget-global-map'
import { widgetBarStackMoreShow } from './configure/bar-charts/widget-bar-stack-more-show'
import { widgetBarLineSingle } from './configure/barline-charts/widget-bar-line-single-chart'
import { widgetSankey } from './configure/flow-charts/widget-sankey'
import { widgetTreemap } from './configure/flow-charts/widget-treemap'
import { widgetShape } from './configure/style-widget/widget-shape'
import { widgetSunburst } from './configure/flow-charts/widget-sunburst'
import { widgetTree } from './configure/flow-charts/widget-tree'
import { widgetWaterfall } from './configure/stat-charts/widget-waterfall'
import { widgetGraph } from './configure/stat-charts/widget-graph'
import { widgetBoxplot } from './configure/stat-charts/widget-boxplot'
import { widgetCandlestick } from './configure/stat-charts/widget-candlestick'
import { widgetCalendarHeatmap } from './configure/stat-charts/widget-calendar-heatmap'
import { widgetParallel } from './configure/stat-charts/widget-parallel'
import { widgetThemeRiver } from './configure/stat-charts/widget-theme-river'
import { widgetPolarBar } from './configure/stat-charts/widget-polar-bar'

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
] // 全部组件定义，顺序即工具栏分组与组内的顺序

/** 是否已有「入场动画」分组 */
const hasEntranceGroup = (groups: unknown[]) =>
  groups.some((group) => (group as { name?: string })?.name === '入场动画')

/**
 * 每个组件都追加「入场动画」分组（见 core/widgets/entrance.ts）：放进配置末尾的折叠分组里，没有折叠分组的组件新建一个。
 * 缺省为无动画，旧大屏加载、保存后仍与原来相同
 */
widgetDefinitions.forEach((tool) => {
  const setup = tool.options.setup
  // 多个组件定义共用同一份配置数组时只加一次
  if (setup.some((item) => Array.isArray(item) && hasEntranceGroup(item))) {
    return
  }
  const last = setup[setup.length - 1]
  if (Array.isArray(last)) {
    last.push(entranceGroup())
  } else {
    setup.push([entranceGroup()])
  }
})
