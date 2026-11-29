/**
 * 桑基图、矩形树图共用的配置分组：标题、标签、提示语、配色、边距、数据、坐标。
 * 配置项的 name 与其他图表组件同名（text、isShowTitle、fontSize、isShowTooltip、customColor 等），面板控件沿用 DynamicForm
 */
import type {
  WidgetOptionGroup,
  WidgetOptionItem
} from '@/views/report/ajreport/dashboard/designer/tools/types'

/** 标题设置 */
export const flowTitleGroup = (text: string): WidgetOptionGroup => ({
  name: '标题设置',
  list: [
    { type: 'el-switch', label: '标题显示', name: 'isShowTitle', required: false, value: true },
    { type: 'el-input-text', label: '标题名', name: 'text', required: false, value: text },
    { type: 'vue-color', label: '字体颜色', name: 'textColor', required: false, value: '#FFD700' },
    {
      type: 'el-input-number',
      label: '字体字号',
      name: 'textFontSize',
      required: false,
      value: 20
    },
    {
      type: 'el-select',
      label: '左右位置',
      name: 'titleLeft',
      required: false,
      selectOptions: [
        { code: 'center', name: '居中' },
        { code: 'left', name: '左对齐' },
        { code: 'right', name: '右对齐' }
      ],
      value: 'center'
    },
    { type: 'el-slider', label: '上下间距', name: 'titleTop', required: false, value: 2 }
  ]
})

/** 标签（节点、矩形上的名称） */
export const flowLabelGroup = (): WidgetOptionGroup => ({
  name: '标签设置',
  list: [
    { type: 'el-switch', label: '显示', name: 'isShow', required: false, value: true },
    { type: 'el-switch', label: '显示数值', name: 'isShowValue', required: false, value: false },
    { type: 'vue-color', label: '字体颜色', name: 'fontColor', required: false, value: '#fff' },
    { type: 'el-input-number', label: '字体字号', name: 'fontSize', required: false, value: 12 }
  ]
})

/** 提示语设置 */
export const flowTooltipGroup = (): WidgetOptionGroup => ({
  name: '提示语设置',
  list: [
    { type: 'el-switch', label: '显示', name: 'isShowTooltip', required: false, value: true },
    {
      type: 'vue-color',
      label: '背景颜色',
      name: 'tooltipBackgroundColor',
      required: false,
      value: '#333'
    },
    { type: 'vue-color', label: '字体颜色', name: 'tooltipColor', required: false, value: '#fff' },
    {
      type: 'el-input-number',
      label: '字体字号',
      name: 'tooltipFontSize',
      required: false,
      value: 12
    }
  ]
})

/** 边距设置（px）：图表主体到组件边缘的距离 */
export const flowMarginGroup = (): WidgetOptionGroup => ({
  name: '边距设置',
  list: [
    { type: 'el-input-number', label: '左边距', name: 'marginLeft', required: false, value: 20 },
    { type: 'el-input-number', label: '右边距', name: 'marginRight', required: false, value: 60 },
    { type: 'el-input-number', label: '上边距', name: 'marginTop', required: false, value: 50 },
    { type: 'el-input-number', label: '下边距', name: 'marginBottom', required: false, value: 20 }
  ]
})

/** 自定义配色 */
export const flowColorGroup = (): WidgetOptionGroup => ({
  name: '自定义配色',
  list: [
    {
      type: 'customColor',
      label: '',
      name: 'customColor',
      required: false,
      value: [
        { color: '#0CD2E6' },
        { color: '#00BFA5' },
        { color: '#FFC722' },
        { color: '#886EFF' },
        { color: '#008DEC' }
      ]
    }
  ]
})

/** 数据：静态数据（staticData）或数据集（dynamicData，按 dictKey 选字段用途） */
export const flowDataItems = (
  chartType: string,
  dictKey: string,
  staticData: Record<string, string | number>[]
): WidgetOptionItem[] => [
  {
    type: 'el-radio-group',
    label: '数据类型',
    name: 'dataType',
    require: false,
    placeholder: '',
    selectValue: true,
    selectOptions: [
      { code: 'staticData', name: '静态数据' },
      { code: 'dynamicData', name: '动态数据' }
    ],
    value: 'staticData'
  },
  {
    type: 'el-input-number',
    label: '刷新时间(毫秒)',
    name: 'refreshTime',
    relactiveDom: 'dataType',
    relactiveDomValue: 'dynamicData',
    value: 600000
  },
  {
    type: 'el-button',
    label: '静态数据',
    name: 'staticData',
    required: false,
    placeholder: '',
    relactiveDom: 'dataType',
    relactiveDomValue: 'staticData',
    value: staticData
  },
  {
    type: 'dycustComponents',
    label: '',
    name: 'dynamicData',
    required: false,
    placeholder: '',
    relactiveDom: 'dataType',
    relactiveDomValue: 'dynamicData',
    chartType,
    dictKey,
    value: ''
  }
]

/** 坐标 */
export const flowPositionItems = (width: number, height: number): WidgetOptionItem[] => [
  { type: 'el-input-number', label: '左边距', name: 'left', required: false, value: 0 },
  { type: 'el-input-number', label: '上边距', name: 'top', required: false, value: 0 },
  {
    type: 'el-input-number',
    label: '宽度',
    name: 'width',
    required: false,
    placeholder: '该容器在1920px大屏中的宽度',
    value: width
  },
  {
    type: 'el-input-number',
    label: '高度',
    name: 'height',
    required: false,
    placeholder: '该容器在1080px大屏中的高度',
    value: height
  }
]
