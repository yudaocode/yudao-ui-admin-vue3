/**
 * 日历热力图 json：数据为「日期、数值」的行；不存在的日期跳过、闰日保留，无观测日显示底色（见 stat-chart-data.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowDataItems,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statBaseItems, statMarginGroup } from './common'

/** 样例：2024 年（闰年）每隔几天一条观测，含 2 月 29 日；另有一条不存在的日期（按规则跳过） */
const sampleRows = () => {
  const rows: Record<string, string | number>[] = []
  const start = Date.UTC(2024, 0, 1)
  for (let day = 0; day < 366; day += 3) {
    const date = new Date(start + day * 86400000).toISOString().slice(0, 10)
    rows.push({ date, value: Math.round(50 + 45 * Math.sin(day / 18) + (day % 7) * 3) })
  }
  rows.push({ date: '2024-02-29', value: 99 })
  rows.push({ date: '2023-02-29', value: 10 })
  return rows
}

export const widgetCalendarHeatmap = {
  code: 'widget-calendar-heatmap',
  type: 'statChart',
  tabName: '统计图',
  label: '日历热力图',
  icon: 'iconrelitu',
  options: {
    setup: [
      ...statBaseItems('日历热力图'),
      [
        {
          name: '日历设置',
          list: [
            {
              type: 'el-input-text',
              label: '范围(YYYY或YYYY-MM)',
              name: 'calendarRange',
              required: false,
              placeholder: '留空按数据自动',
              value: ''
            },
            {
              type: 'el-select',
              label: '方向',
              name: 'calendarOrient',
              required: false,
              selectOptions: [
                { code: 'horizontal', name: '横向' },
                { code: 'vertical', name: '纵向' }
              ],
              value: 'horizontal'
            },
            {
              type: 'el-switch',
              label: '显示年份',
              name: 'isShowYearLabel',
              required: false,
              value: true
            },
            {
              type: 'vue-color',
              label: '无观测底色',
              name: 'calendarEmptyColor',
              required: false,
              value: 'rgba(255,255,255,0.06)'
            },
            {
              type: 'vue-color',
              label: '格子边框',
              name: 'calendarBorderColor',
              required: false,
              value: '#0e1a2b'
            },
            {
              type: 'vue-color',
              label: '月份分隔线',
              name: 'calendarSplitColor',
              required: false,
              value: '#3a4659'
            }
          ]
        },
        {
          name: '色阶设置',
          list: [
            {
              type: 'el-switch',
              label: '显示色阶',
              name: 'isShowVisualMap',
              required: false,
              value: true
            },
            {
              type: 'el-input-number',
              label: '最小值',
              name: 'visualMin',
              required: false,
              placeholder: '留空按数据',
              value: null
            },
            {
              type: 'el-input-number',
              label: '最大值',
              name: 'visualMax',
              required: false,
              placeholder: '留空按数据',
              value: null
            },
            {
              type: 'el-switch',
              label: '格内显示数值',
              name: 'isShowValue',
              required: false,
              value: false
            },
            {
              type: 'vue-color',
              label: '文字颜色',
              name: 'fontColor',
              required: false,
              value: '#c0c4cc'
            },
            {
              type: 'el-input-number',
              label: '文字字号',
              name: 'fontSize',
              required: false,
              value: 10
            }
          ]
        },
        flowTitleGroup('日历热力图'),
        flowTooltipGroup(),
        // 左边距放得下星期和竖排年份，下边距放得下色阶两端的数值（40、50 时年份被左边缘裁掉、数值压在最后一行格子上）
        statMarginGroup(60, 20, 60, 72),
        {
          name: '色阶配色',
          list: [
            {
              type: 'customColor',
              label: '',
              name: 'customColor',
              required: false,
              value: [
                { color: '#0e3a5a' },
                { color: '#0CD2E6' },
                { color: '#FFC722' },
                { color: '#F56C6C' }
              ]
            }
          ]
        }
      ]
    ],
    data: flowDataItems('widget-calendar-heatmap', 'CALENDAR_HEATMAP_PROPERTIES', sampleRows()),
    position: flowPositionItems(900, 260)
  }
} satisfies WidgetTool
