/**
 * 统计图族（瀑布、关系、箱线、K 线、日历热力、平行坐标、主题河流、极坐标柱）共用的配置分组。
 * 标题、标签、提示语、配色、数据、坐标沿用桑基图的 flow-charts/common.ts；这里补边距（缺省值按图型给）和坐标轴分组。
 * 渲染侧对应 components/widgets/stat/stat-options.ts
 */
import type {
  WidgetOptionGroup,
  WidgetOptionItem
} from '@/views/report/ajreport/dashboard/designer/tools/types'

/** 边距设置（px）：图表主体到组件边缘的距离；各图型的缺省值不同 */
export const statMarginGroup = (
  left: number,
  right: number,
  top: number,
  bottom: number
): WidgetOptionGroup => ({
  name: '边距设置',
  list: [
    { type: 'el-input-number', label: '左边距', name: 'marginLeft', required: false, value: left },
    {
      type: 'el-input-number',
      label: '右边距',
      name: 'marginRight',
      required: false,
      value: right
    },
    { type: 'el-input-number', label: '上边距', name: 'marginTop', required: false, value: top },
    {
      type: 'el-input-number',
      label: '下边距',
      name: 'marginBottom',
      required: false,
      value: bottom
    }
  ]
})

/** 坐标轴：文字颜色、字号、轴线颜色、分隔线 */
export const statAxisGroup = (): WidgetOptionGroup => ({
  name: '坐标轴设置',
  list: [
    {
      type: 'vue-color',
      label: '文字颜色',
      name: 'axisLabelColor',
      required: false,
      value: '#c0c4cc'
    },
    {
      type: 'el-input-number',
      label: '文字字号',
      name: 'axisFontSize',
      required: false,
      value: 12
    },
    {
      type: 'vue-color',
      label: '轴线颜色',
      name: 'axisLineColor',
      required: false,
      value: '#5b6b7f'
    },
    { type: 'el-switch', label: '分隔线', name: 'isShowSplitLine', required: false, value: true },
    {
      type: 'vue-color',
      label: '分隔线颜色',
      name: 'splitLineColor',
      required: false,
      value: 'rgba(255,255,255,0.12)'
    }
  ]
})

/** 图例开关 */
export const statLegendItem = (value = true): WidgetOptionItem => ({
  type: 'el-switch',
  label: '显示图例',
  name: 'isShowLegend',
  required: false,
  value
})

/** 图层名称、背景颜色：每个组件 setup 的前两项 */
export const statBaseItems = (layerName: string): WidgetOptionItem[] => [
  {
    type: 'el-input-text',
    label: '图层名称',
    name: 'layerName',
    required: false,
    value: layerName
  },
  { type: 'vue-color', label: '背景颜色', name: 'background', required: false, value: '' }
]
