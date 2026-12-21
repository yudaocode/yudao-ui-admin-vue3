/**
 * 桑基图 json：数据为「源节点、目标节点、数值」的行，同一源、目标的多行合并为一条边（见 flowChartData.ts）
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

export const widgetSankey = {
  code: 'widget-sankey',
  type: 'sankey',
  tabName: '桑基图',
  label: '桑基图',
  icon: 'iconzhongzhuan',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        value: '桑基图'
      },
      { type: 'vue-color', label: '背景颜色', name: 'background', required: false, value: '' },
      [
        {
          name: '节点设置',
          list: [
            {
              type: 'el-select',
              label: '方向',
              name: 'sankeyOrient',
              required: false,
              selectOptions: [
                { code: 'horizontal', name: '横向' },
                { code: 'vertical', name: '纵向' }
              ],
              value: 'horizontal'
            },
            {
              type: 'el-select',
              label: '对齐',
              name: 'sankeyNodeAlign',
              required: false,
              selectOptions: [
                { code: 'justify', name: '两端' },
                { code: 'left', name: '起点' },
                { code: 'right', name: '终点' }
              ],
              value: 'justify'
            },
            {
              type: 'el-input-number',
              label: '节点宽度',
              name: 'nodeWidth',
              required: false,
              value: 20
            },
            {
              type: 'el-input-number',
              label: '节点间距',
              name: 'nodeGap',
              required: false,
              value: 8
            }
          ]
        },
        {
          name: '连线设置',
          list: [
            {
              type: 'el-select',
              label: '颜色',
              name: 'sankeyLineColor',
              required: false,
              selectOptions: [
                { code: 'gradient', name: '渐变' },
                { code: 'source', name: '同源节点' },
                { code: 'target', name: '同目标节点' }
              ],
              value: 'gradient'
            },
            { type: 'el-slider', label: '透明度', name: 'lineOpacity', required: false, value: 40 },
            {
              type: 'el-slider',
              label: '弯曲度',
              name: 'lineCurveness',
              required: false,
              value: 50
            }
          ]
        },
        flowTitleGroup('桑基图'),
        flowLabelGroup(),
        flowTooltipGroup(),
        flowMarginGroup(),
        flowColorGroup()
      ]
    ],
    // 样例：官网 → 注册出现两行，合并为 150
    data: flowDataItems('widget-sankey', 'SANKEY_PROPERTIES', [
      { source: '官网', target: '注册', value: 120 },
      { source: '广告', target: '注册', value: 80 },
      { source: '注册', target: '下单', value: 90 },
      { source: '注册', target: '流失', value: 110 },
      { source: '下单', target: '复购', value: 35 },
      { source: '官网', target: '注册', value: 30 }
    ]),
    position: flowPositionItems(600, 360)
  }
} satisfies WidgetTool
