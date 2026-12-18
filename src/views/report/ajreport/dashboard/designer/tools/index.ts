/*
 * @Descripttion: 大屏设置项
 * @version:
 * @Author: Devli
 * @Date: 2021-3-23 13:01:07
 * @LastEditors: qianlishi
 * @LastEditTime: 2023-3-9 15:00:35
 */
import type { ScreenConfig, WidgetTool } from './types'

import { screenConfig } from './configure/screen'
import { widgetDefinitions } from './widget-definitions'

/** 工具栏的一个分组 */
interface WidgetToolGroup {
  name: string
  type: string
  list: WidgetTool[]
}

/**
 * 按 type 分组，组的顺序和组内顺序都按定义清单里第一次出现的先后；
 * 同时把每个组件定义的 widgetId 置为空串（有副作用）
 */
const groupToolsByType = (tools: WidgetTool[]): WidgetToolGroup[] => {
  const groups: WidgetToolGroup[] = []
  for (const tool of tools) {
    tool.widgetId = ''
    const group = groups.find((item) => item.type === tool.type)
    if (group) {
      group.list.push(tool)
    } else {
      groups.push({ name: tool.tabName, type: tool.type, list: [tool] })
    }
  }
  return groups
}

/** 工具栏分组 */
const widgetTools = groupToolsByType(widgetDefinitions)

/** 按 code 取配置：'screen' 是大屏根配置，其余是组件定义；找不到返回 undefined */
const getToolByCode = (code: string): ScreenConfig | WidgetTool | undefined => {
  if (code === 'screen') {
    return screenConfig
  }
  return widgetDefinitions.find((item) => item.code === code)
}

export { widgetTools, getToolByCode }
