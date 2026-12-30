/**
 * 箱线图 json：数据为「分类 + 样本值」或「分类 + 最小、Q1、中位、Q3、最大」的行（见 stat-chart-data.ts 的 buildBoxplotData）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statAxisGroup, statBaseItems, statMarginGroup } from './common'

export const widgetBoxplot = {
  code: 'widget-boxplot',
  type: 'statChart',
  tabName: '统计图',
  label: '箱线图',
  icon: 'iconduidietu',
  options: {
    setup: [
      ...statBaseItems('箱线图'),
      [
        {
          name: '箱体设置',
          list: [
            { type: 'el-slider', label: '箱宽(%)', name: 'boxWidth', required: false, value: 40 },
            {
              type: 'vue-color',
              label: '填充颜色',
              name: 'boxFillColor',
              required: false,
              value: 'rgba(12,210,230,0.25)'
            },
            {
              type: 'el-switch',
              label: '显示离群点',
              name: 'isShowOutlier',
              required: false,
              value: true
            },
            {
              type: 'vue-color',
              label: '离群点颜色',
              name: 'outlierColor',
              required: false,
              value: '#FFC722'
            }
          ]
        },
        flowTitleGroup('箱线图'),
        statAxisGroup(),
        flowTooltipGroup(),
        statMarginGroup(20, 20, 50, 20),
        flowColorGroup()
      ]
    ],
    // 样例：A、B 按样本计算（A 含离群点 95），C 为已算好的五值
    data: flowDataItems('widget-boxplot', 'BOXPLOT_PROPERTIES', [
      { name: '一车间', value: 32 },
      { name: '一车间', value: 38 },
      { name: '一车间', value: 41 },
      { name: '一车间', value: 45 },
      { name: '一车间', value: 52 },
      { name: '一车间', value: 95 },
      { name: '二车间', value: 22 },
      { name: '二车间', value: 30 },
      { name: '二车间', value: 36 },
      { name: '二车间', value: 44 },
      { name: '二车间', value: 61 },
      { name: '三车间', min: 18, q1: 28, median: 40, q3: 52, max: 66 }
    ]),
    position: flowPositionItems(600, 360)
  }
} satisfies WidgetTool
