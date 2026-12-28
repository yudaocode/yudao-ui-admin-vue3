/**
 * 旭日图 json：与矩形树图同为「路径、数值」的行，路径用 / 分隔各级，整形复用 buildTreemapData（见 flowChartData.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowLabelGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from './common'

export const widgetSunburst = {
  code: 'widget-sunburst',
  type: 'treemap',
  tabName: '层级图',
  label: '旭日图',
  icon: 'iconicon_tubiao_bingtu',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        value: '旭日图'
      },
      { type: 'vue-color', label: '背景颜色', name: 'background', required: false, value: '' },
      [
        {
          name: '扇区设置',
          list: [
            {
              type: 'el-select',
              label: '排序',
              name: 'sunburstSort',
              required: false,
              selectOptions: [
                { code: 'desc', name: '数值降序' },
                { code: 'asc', name: '数值升序' },
                { code: 'none', name: '数据顺序' }
              ],
              value: 'desc'
            },
            {
              type: 'el-switch',
              label: '点击下钻',
              name: 'sunburstDrill',
              required: false,
              value: false
            },
            {
              type: 'el-slider',
              label: '内半径(%)',
              name: 'sunburstInnerRadius',
              required: false,
              value: 12
            },
            {
              type: 'el-slider',
              label: '外半径(%)',
              name: 'sunburstOuterRadius',
              required: false,
              value: 88
            },
            {
              type: 'vue-color',
              label: '边框颜色',
              name: 'sunburstBorderColor',
              required: false,
              value: '#0e1a2b'
            },
            {
              type: 'el-input-number',
              label: '边框宽度',
              name: 'sunburstBorderWidth',
              required: false,
              value: 1
            }
          ]
        },
        flowTitleGroup('旭日图'),
        flowLabelGroup(),
        flowTooltipGroup(),
        flowColorGroup()
      ]
    ],
    // 样例：两级组织；「华北/天津」数值为 0（空分支，扇区角度为 0）
    data: flowDataItems('widget-sunburst', 'TREEMAP_PROPERTIES', [
      { path: '华东/上海', value: 320 },
      { path: '华东/江苏', value: 360 },
      { path: '华南/广东', value: 560 },
      { path: '华南/福建', value: 140 },
      { path: '华北/北京', value: 280 },
      { path: '华北/天津', value: 0 }
    ]),
    position: flowPositionItems(420, 420)
  }
} satisfies WidgetTool
