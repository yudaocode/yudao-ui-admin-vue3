/**
 * AJ 大屏自己的 ECharts 入口：在宿主 echarts/core 上按需注册大屏组件用到的图表、组件、渲染器和特性；主题用 ECharts 6 默认主题，不再注册 v5 兼容主题。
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
import { LabelLayout, UniversalTransition } from 'echarts/features'
import { CanvasRenderer } from 'echarts/renderers'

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
  // 特性。不再注册 LegacyGridContainLabel：echarts.use 是全局的，注册后宿主页面的 containLabel 会因「是否进过大屏」
  // 而改走旧算法；大屏的 containLabel 改用 ECharts 6 原生布局
  LabelLayout,
  UniversalTransition,
  // 渲染器
  CanvasRenderer
])

export { echarts }
