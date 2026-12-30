/**
 * 平行坐标 json：每行一条折线，name 为名称，其余键各是一根坐标轴（见 stat-chart-data.ts 的 buildParallelData）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statBaseItems, statLegendItem, statMarginGroup } from './common'

export const widgetParallel = {
  code: 'widget-parallel',
  type: 'statChart',
  tabName: '统计图',
  label: '平行坐标',
  icon: 'iconzhexian',
  options: {
    setup: [
      ...statBaseItems('平行坐标'),
      [
        {
          name: '折线设置',
          list: [
            {
              type: 'el-input-number',
              label: '线宽',
              name: 'parallelLineWidth',
              required: false,
              value: 2
            },
            { type: 'el-slider', label: '透明度', name: 'lineOpacity', required: false, value: 85 },
            {
              type: 'el-switch',
              label: '平滑',
              name: 'parallelSmooth',
              required: false,
              value: false
            },
            statLegendItem()
          ]
        },
        {
          name: '坐标轴设置',
          list: [
            {
              type: 'vue-color',
              label: '轴名颜色',
              name: 'fontColor',
              required: false,
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '轴名字号',
              name: 'fontSize',
              required: false,
              value: 12
            },
            {
              type: 'vue-color',
              label: '刻度颜色',
              name: 'axisLabelColor',
              required: false,
              value: '#c0c4cc'
            },
            {
              type: 'el-input-number',
              label: '刻度字号',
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
            }
          ]
        },
        flowTitleGroup('平行坐标'),
        flowTooltipGroup(),
        // 上边距放得下标题和轴名：轴名在坐标轴顶端之上，60 时居中的标题压在中间那根轴的轴名上
        statMarginGroup(50, 50, 84, 40),
        flowColorGroup()
      ]
    ],
    // 样例：「等级」为分类轴；产品 C 缺成本，在该轴断开
    data: flowDataItems('widget-parallel', 'PARALLEL_PROPERTIES', [
      { name: '产品A', 质量: 95, 性能: 82, 体验: 71, 成本: 88, 等级: '高' },
      { name: '产品B', 质量: 78, 性能: 90, 体验: 85, 成本: 70, 等级: '中' },
      { name: '产品C', 质量: 65, 性能: 72, 体验: 93, 等级: '中' },
      { name: '产品D', 质量: 88, 性能: 68, 体验: 76, 成本: 95, 等级: '低' }
    ]),
    position: flowPositionItems(640, 360)
  }
} satisfies WidgetTool
