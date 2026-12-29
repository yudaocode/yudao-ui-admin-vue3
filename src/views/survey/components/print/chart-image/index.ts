import type { EChartsOption } from 'echarts'

import echarts from '@/plugins/echarts'

/**
 * 图表转 2 倍图，打印时不依赖画布
 *
 * @param option 图表配置
 * @param width 宽度，单位像素
 * @param height 高度，单位像素
 * @returns PNG 的 Data URL
 */
export function renderChartImage(option: EChartsOption, width = 680, height = 300): string {
  const chart = echarts.init(document.createElement('div'), 'default', {
    width,
    height,
    devicePixelRatio: 2
  })
  try {
    chart.setOption({ ...option, animation: false })
    return chart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' })
  } finally {
    chart.dispose()
  }
}
