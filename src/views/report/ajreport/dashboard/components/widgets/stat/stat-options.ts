/**
 * 统计图族（瀑布、关系、箱线、K 线、日历热力、平行坐标、主题河流、极坐标柱）与旭日图共用的 ECharts 配置片段：
 * 标题、提示语、配色、边距、坐标轴。配置项名称与桑基图、矩形树图一致（见 designer/tools/configure/flow-charts/common.ts），
 * 各组件只拼自己的 series
 */
import echarts from '@/plugins/echarts'

type Setup = Record<string, any>

/** 标题 */
export const buildTitle = (setup: Setup) => ({
  text: setup.text,
  show: setup.isShowTitle,
  left: setup.titleLeft,
  top: (setup.titleTop ?? 2) + '%',
  textStyle: { color: setup.textColor, fontSize: setup.textFontSize }
})

/** 提示语；formatter 返回的字符串 ECharts 按 HTML 显示，来自数据的文字须先经 encodeHTML */
export const buildTooltip = (setup: Setup, extra: Record<string, any> = {}) => ({
  trigger: 'item',
  show: setup.isShowTooltip,
  backgroundColor: setup.tooltipBackgroundColor,
  borderColor: setup.tooltipBackgroundColor,
  textStyle: { color: setup.tooltipColor, fontSize: setup.tooltipFontSize },
  confine: true,
  ...extra
})

/** 自定义配色 */
export const buildColors = (setup: Setup): string[] =>
  (setup.customColor || []).map((item) => item.color).filter((color) => !!color)

/** 边距：图表主体到组件边缘的距离（px），grid、calendar、singleAxis、parallel 共用 */
export const buildMargin = (setup: Setup) => ({
  left: setup.marginLeft ?? 20,
  right: setup.marginRight ?? 20,
  top: setup.marginTop ?? 50,
  bottom: setup.marginBottom ?? 20
})

/** 坐标轴文字、轴线、分隔线（统计图族的「坐标轴设置」分组） */
export const buildAxisStyle = (setup: Setup) => ({
  axisLabel: { color: setup.axisLabelColor || '#c0c4cc', fontSize: setup.axisFontSize || 12 },
  axisLine: { lineStyle: { color: setup.axisLineColor || '#5b6b7f' } },
  splitLine: {
    show: setup.isShowSplitLine !== false,
    lineStyle: { color: setup.splitLineColor || 'rgba(255,255,255,0.12)' }
  }
})

/** 文字转义后拼进 HTML 提示 */
export const encodeHTML = (value: unknown) => echarts.format.encodeHTML(String(value ?? ''))

/** 数值显示：保留原值，非数字为 -- */
export const formatValue = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? String(Number(value.toFixed(10))) : '--'
