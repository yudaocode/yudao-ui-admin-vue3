/**
 * 极坐标柱 json：数据为「名称、数值」的行（见 stat-chart-data.ts 的 buildPolarBarData）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statBaseItems } from './common'

export const widgetPolarBar = {
  code: 'widget-polar-bar',
  type: 'statChart',
  tabName: '统计图',
  label: '极坐标柱',
  icon: 'iconyibiaopan',
  options: {
    setup: [
      ...statBaseItems('极坐标柱'),
      [
        {
          name: '极坐标设置',
          list: [
            {
              type: 'el-select',
              label: '方向',
              name: 'polarDirection',
              required: false,
              selectOptions: [
                { code: 'radial', name: '径向' },
                { code: 'ring', name: '环形' }
              ],
              value: 'radial'
            },
            {
              type: 'el-slider',
              label: '内半径(%)',
              name: 'polarInnerRadius',
              required: false,
              value: 15
            },
            {
              type: 'el-slider',
              label: '外半径(%)',
              name: 'polarOuterRadius',
              required: false,
              value: 72
            },
            {
              type: 'el-slider',
              label: '柱宽(%)',
              name: 'polarBarWidth',
              required: false,
              value: 60
            },
            {
              type: 'el-input-number',
              label: '数值上限',
              name: 'polarMax',
              required: false,
              placeholder: '留空按数据',
              value: null
            },
            {
              type: 'el-switch',
              label: '圆角',
              name: 'polarRoundCap',
              required: false,
              value: true
            },
            {
              type: 'el-switch',
              label: '数值刻度',
              name: 'isShowValueAxis',
              required: false,
              value: true
            }
          ]
        },
        {
          name: '标签设置',
          list: [
            {
              type: 'el-switch',
              label: '显示数值',
              name: 'isShowValue',
              required: false,
              value: false
            },
            {
              type: 'vue-color',
              label: '字体颜色',
              name: 'fontColor',
              required: false,
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '字体字号',
              name: 'fontSize',
              required: false,
              value: 12
            }
          ]
        },
        {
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
            {
              type: 'el-switch',
              label: '分隔线',
              name: 'isShowSplitLine',
              required: false,
              value: true
            },
            {
              type: 'vue-color',
              label: '分隔线颜色',
              name: 'splitLineColor',
              required: false,
              value: 'rgba(255,255,255,0.12)'
            }
          ]
        },
        flowTitleGroup('极坐标柱'),
        flowTooltipGroup(),
        flowColorGroup()
      ]
    ],
    // 样例：杭州缺数值，保留扇区
    data: flowDataItems('widget-polar-bar', 'POLAR_BAR_PROPERTIES', [
      { name: '北京', value: 92 },
      { name: '上海', value: 85 },
      { name: '广州', value: 76 },
      { name: '深圳', value: 88 },
      { name: '杭州', value: '' },
      { name: '成都', value: 64 }
    ]),
    position: flowPositionItems(480, 420)
  }
} satisfies WidgetTool
