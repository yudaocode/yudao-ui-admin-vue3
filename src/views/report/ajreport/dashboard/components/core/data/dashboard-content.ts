import type { AjDashboardContentVO, AjDashboardWidgetVO } from '@/api/report/ajreport/dashboard'
import { isPlainObject } from '@/utils'

/**
 * 解析大屏设计详情的 content：设计器加载（designer/composables/usePersist.ts）、后台预览与匿名分享（viewer/index.vue）共用。
 * content 是设计器保存时生成的 JSON 串 {dashboard, widgets}，后端原样存取、不校验字段；报表编号、编码、版本号等元信息取详情顶层，不在这里。
 *
 * 组件值的 setup、data、position、collapse 缺省时补空对象（导入的 AJ-Report 文件也可能不带）：
 * 设计器、查看器直接读 value.setup.widgetId 等；组件、组件值上的其他字段原样保留
 *
 * @return 设计内容；还没保存过设计（content 为空）时返回 null；
 *         读不出（不是 JSON、dashboard 不是对象、widgets 不是数组或组件不是对象）时返回 undefined，由调用方按读取失败处理
 */
export function parseDashboardContent(
  content?: string | null
): AjDashboardContentVO | null | undefined {
  if (!content) {
    return null
  }
  let parsed: any
  try {
    parsed = JSON.parse(content)
  } catch {
    return undefined
  }
  if (
    !isPlainObject(parsed) ||
    !isPlainObject(parsed.dashboard) ||
    !Array.isArray(parsed.widgets) ||
    !parsed.widgets.every((widget) => isPlainObject(widget))
  ) {
    return undefined
  }
  return {
    dashboard: parsed.dashboard,
    widgets: parsed.widgets.map(normalizeWidget)
  }
}

/** 组件值的缺省属性补空对象，其余原样 */
const normalizeWidget = (widget: AjDashboardWidgetVO): AjDashboardWidgetVO => {
  const value = isPlainObject(widget.value) ? widget.value : {}
  return {
    ...widget,
    value: {
      ...value,
      setup: value.setup || {},
      data: value.data || {},
      position: value.position || {},
      collapse: value.collapse || {}
    }
  }
}
