/**
 * 瀑布图 json：数据为「名称、数值、类型（可选）」的行，首行为期初、其余为增减，类型为合计、期末等的行画累计（见 stat-chart-data.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowDataItems,
  flowLabelGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statAxisGroup, statBaseItems, statMarginGroup } from './common'

export const widgetWaterfall = {
  code: 'widget-waterfall',
  type: 'statChart',
  tabName: '统计图',
  label: '瀑布图',
  icon: 'iconzhuzhuangtu',
  options: {
    setup: [
      ...statBaseItems('瀑布图'),
      [
        {
          name: '瀑布设置',
          list: [
            {
              type: 'el-switch',
              label: '首行为期初',
              name: 'waterfallFirstAsStart',
              required: false,
              value: true
            },
            {
              type: 'el-switch',
              label: '自动追加期末',
              name: 'waterfallAppendTotal',
              required: false,
              value: true
            },
            {
              type: 'el-input-text',
              label: '期末名称',
              name: 'waterfallTotalName',
              required: false,
              value: '期末'
            },
            {
              type: 'vue-color',
              label: '增加颜色',
              name: 'increaseColor',
              required: false,
              value: '#36CBCB'
            },
            {
              type: 'vue-color',
              label: '减少颜色',
              name: 'decreaseColor',
              required: false,
              value: '#F56C6C'
            },
            {
              type: 'vue-color',
              label: '期初/合计颜色',
              name: 'totalColor',
              required: false,
              value: '#409EFF'
            },
            {
              type: 'el-slider',
              label: '柱宽(%)',
              name: 'waterfallBarWidth',
              required: false,
              value: 50
            }
          ]
        },
        flowTitleGroup('瀑布图'),
        flowLabelGroup(),
        statAxisGroup(),
        flowTooltipGroup(),
        statMarginGroup(20, 20, 50, 20)
      ]
    ],
    // 样例：期初 120，增 80、减 50、增 30、减 40，自动追加期末 140
    data: flowDataItems('widget-waterfall', 'WATERFALL_PROPERTIES', [
      { name: '期初余额', value: 120 },
      { name: '销售收入', value: 80 },
      { name: '采购支出', value: -50 },
      { name: '其他收入', value: 30 },
      { name: '运营支出', value: -40 }
    ]),
    position: flowPositionItems(600, 360)
  }
} satisfies WidgetTool
