/**
 * AJ 大屏自己的 ECharts 入口：在宿主 echarts/core 上按需注册大屏组件用到的图表、组件、渲染器、特性和 v5 兼容主题。
 * 不改宿主 src/plugins/echarts。词云（echarts-wordcloud）不在这里静态导入，由词云组件动态引入。
 *
 * 用法：import { echarts } from '@/views/report/ajreport/dashboard/designer/support/echarts'
 * 之后 echarts.graphic.LinearGradient、echarts.registerMap、echarts.getMap、echarts.init 等照常使用。
 */
// TODO @AI：能不能重构，使用系统的 echarts；兼容掉！！！或者说，我想升级到 v6（目前系统是iv6 的把？？？）
import * as echarts from 'echarts/core'
import {
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  EffectScatterChart,
  LinesChart,
  MapChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  RadarChart,
  PictorialBarChart,
  CustomChart
} from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
  GeoComponent,
  PolarComponent,
  RadarComponent,
  ToolboxComponent,
  MarkLineComponent,
  MarkPointComponent,
  MarkAreaComponent,
  GraphicComponent,
  DatasetComponent,
  TransformComponent,
  TimelineComponent,
  AxisPointerComponent,
  CalendarComponent,
  AriaComponent
} from 'echarts/components'
import { LegacyGridContainLabel, LabelLayout, UniversalTransition } from 'echarts/features'
import { CanvasRenderer } from 'echarts/renderers'
import { registerV5Theme } from './v5Theme'

/** v5 兼容主题名：VChart 初始化时使用 */
export const ECHARTS_THEME = 'v5'

echarts.use([
  // 图表
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  EffectScatterChart,
  LinesChart,
  MapChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  RadarChart,
  PictorialBarChart,
  CustomChart,
  // 组件
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
  GeoComponent,
  PolarComponent,
  RadarComponent,
  ToolboxComponent,
  MarkLineComponent,
  MarkPointComponent,
  MarkAreaComponent,
  GraphicComponent,
  DatasetComponent,
  TransformComponent,
  TimelineComponent,
  AxisPointerComponent,
  CalendarComponent,
  AriaComponent,
  // 特性：ECharts 6 下 grid.containLabel 需要它，布局才与 v5 一致
  LegacyGridContainLabel,
  LabelLayout,
  UniversalTransition,
  // 渲染器
  CanvasRenderer
])

// v5 兼容主题（echarts/theme/v5.js 是依赖全局 echarts 的 UMD，无法直接 import，见 v5Theme.js）
registerV5Theme(echarts)

export { echarts }
