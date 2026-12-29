/**
 * 主题河流 json：数据为「日期、数值、主题」的行，缺的日期补 0 对齐（见 stat-chart-data.ts 的 buildThemeRiverData）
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
import { statAxisGroup, statBaseItems, statLegendItem, statMarginGroup } from './common'

/** 示例数据：三个主题连续 10 天，半导体缺 03-05 */
const sampleRows = () => {
  const topics = [
    { name: '人工智能', base: 30 },
    { name: '新能源', base: 22 },
    { name: '半导体', base: 18 }
  ]
  const rows: Record<string, string | number>[] = []
  topics.forEach((topic, t) => {
    for (let i = 0; i < 10; i++) {
      // 半导体缺 03-05，按规则补 0
      if (t === 2 && i === 4) {
        continue
      }
      rows.push({
        date: `2024-03-${String(i + 1).padStart(2, '0')}`,
        value: Math.max(3, topic.base + Math.round(Math.sin(i + t * 2) * 10)),
        name: topic.name
      })
    }
  })
  return rows
}

export const widgetThemeRiver = {
  code: 'widget-theme-river',
  type: 'statChart',
  tabName: '统计图',
  label: '主题河流',
  icon: 'iconduibitupu',
  options: {
    setup: [
      ...statBaseItems('主题河流'),
      statLegendItem(),
      [
        flowTitleGroup('主题河流'),
        flowLabelGroup(),
        statAxisGroup(),
        flowTooltipGroup(),
        statMarginGroup(40, 40, 60, 40),
        flowColorGroup()
      ]
    ],
    data: flowDataItems('widget-theme-river', 'THEME_RIVER_PROPERTIES', sampleRows()),
    position: flowPositionItems(700, 360)
  }
} satisfies WidgetTool
