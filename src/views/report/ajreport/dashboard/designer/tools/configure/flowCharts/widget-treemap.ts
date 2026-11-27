/**
 * 矩形树图 json：数据为「路径、数值」的行，路径用 / 分隔各级，同一路径相加、父级为子级之和（见 flowChartData.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
import {
  flowColorGroup,
  flowDataItems,
  flowLabelGroup,
  flowMarginGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from './common'

export const widgetTreemap = {
  code: 'widget-treemap',
  type: 'treemap',
  tabName: '矩形树图',
  label: '矩形树图',
  icon: 'icon511tongji_shutu',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        value: '矩形树图'
      },
      { type: 'vue-color', label: '背景颜色', name: 'background', required: false, value: '' },
      [
        {
          name: '矩形设置',
          list: [
            {
              type: 'el-select',
              label: '排序',
              name: 'treemapSort',
              required: false,
              selectOptions: [
                { code: 'desc', name: '数值降序' },
                { code: 'asc', name: '数值升序' },
                { code: 'none', name: '数据顺序' }
              ],
              value: 'desc'
            },
            {
              // 开启后点击矩形放大到该节点，并显示面包屑用于返回上级；默认关闭
              type: 'el-switch',
              label: '点击下钻',
              name: 'treemapDrill',
              required: false,
              value: false
            },
            {
              type: 'vue-color',
              label: '边框颜色',
              name: 'treemapBorderColor',
              required: false,
              value: '#0e1a2b'
            },
            {
              type: 'el-input-number',
              label: '间隔',
              name: 'treemapGapWidth',
              required: false,
              value: 1
            }
          ]
        },
        flowTitleGroup('矩形树图'),
        flowLabelGroup(),
        flowTooltipGroup(),
        flowMarginGroup(),
        flowColorGroup()
      ]
    ],
    // 样例：华南/广东/深圳 出现两行，合并为 340
    data: flowDataItems('widget-treemap', 'TREEMAP_PROPERTIES', [
      { path: '华东/上海', value: 320 },
      { path: '华东/江苏/南京', value: 150 },
      { path: '华东/江苏/苏州', value: 210 },
      { path: '华南/广东/广州', value: 260 },
      { path: '华南/广东/深圳', value: 300 },
      { path: '华北/北京', value: 280 },
      { path: '华南/广东/深圳', value: 40 }
    ]),
    position: flowPositionItems(600, 360)
  }
} satisfies WidgetTool
