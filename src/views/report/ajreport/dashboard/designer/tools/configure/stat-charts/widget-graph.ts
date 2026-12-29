/**
 * 关系图 json：数据为「源节点、目标节点、权重、分类」的行，目标为空的行是孤立节点（见 stat-chart-data.ts 的 buildGraphData）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowLabelGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statBaseItems, statLegendItem, statMarginGroup } from './common'

export const widgetGraph = {
  code: 'widget-graph',
  type: 'statChart',
  tabName: '统计图',
  label: '关系图',
  icon: 'iconAPIwangguan',
  options: {
    setup: [
      ...statBaseItems('关系图'),
      [
        {
          name: '布局设置',
          list: [
            {
              type: 'el-select',
              label: '布局',
              name: 'graphLayout',
              required: false,
              selectOptions: [
                { code: 'force', name: '力导向' },
                { code: 'circular', name: '环形' }
              ],
              value: 'force'
            },
            {
              type: 'el-switch',
              label: '缩放平移',
              name: 'graphRoam',
              required: false,
              value: true
            },
            {
              type: 'el-switch',
              label: '有向箭头',
              name: 'graphDirected',
              required: false,
              value: true
            },
            {
              type: 'el-input-number',
              label: '节点最小尺寸',
              name: 'nodeSizeMin',
              required: false,
              value: 16
            },
            {
              type: 'el-input-number',
              label: '节点最大尺寸',
              name: 'nodeSizeMax',
              required: false,
              value: 48
            },
            {
              type: 'el-input-number',
              label: '斥力',
              name: 'graphRepulsion',
              required: false,
              placeholder: '按 600×400 计，随组件尺寸缩放',
              value: 400
            },
            {
              type: 'el-input-number',
              label: '边长',
              name: 'graphEdgeLength',
              required: false,
              placeholder: '按 600×400 计，随组件尺寸缩放',
              value: 110
            },
            statLegendItem()
          ]
        },
        {
          name: '连线设置',
          list: [
            {
              type: 'el-select',
              label: '颜色',
              name: 'graphLineColor',
              required: false,
              selectOptions: [
                { code: 'source', name: '同源节点' },
                { code: 'target', name: '同目标节点' },
                { code: '#7f8c9d', name: '灰色' }
              ],
              value: 'source'
            },
            { type: 'el-slider', label: '透明度', name: 'lineOpacity', required: false, value: 50 },
            {
              type: 'el-slider',
              label: '弯曲度',
              name: 'lineCurveness',
              required: false,
              value: 10
            }
          ]
        },
        flowTitleGroup('关系图'),
        flowLabelGroup(),
        flowTooltipGroup(),
        statMarginGroup(30, 30, 50, 40),
        flowColorGroup()
      ]
    ],
    // 样例：设备依赖，备份机为孤立节点
    data: flowDataItems('widget-graph', 'GRAPH_PROPERTIES', [
      { source: '网关', target: '应用服务', value: 120, category: '接入层' },
      { source: '应用服务', target: '数据库', value: 80, category: '服务层' },
      { source: '应用服务', target: '缓存', value: 60 },
      { source: '应用服务', target: '消息队列', value: 40 },
      { source: '消息队列', target: '日志中心', value: 30, category: '服务层' },
      { source: '数据库', category: '存储层' },
      { source: '备份机', category: '存储层' }
    ]),
    position: flowPositionItems(600, 400)
  }
} satisfies WidgetTool
