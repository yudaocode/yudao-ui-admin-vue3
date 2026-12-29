import type { EChartsOption } from 'echarts'

import echarts from '@/plugins/echarts'

import { buildStaticOption } from './chart'

/**
 * 图表转 2 倍图，打印时不依赖画布
 *
 * @param option 图表配置
 * @param width 宽度，单位像素
 * @param height 高度，单位像素；图例换行时，图片会相应增高
 * @returns PNG 的 Data URL
 */
export function renderChartImage(option: EChartsOption, width = 680, height = 300): string {
  const { extraHeight, option: staticOption } = buildStaticOption(option, width)
  const chart = echarts.init(document.createElement('div'), 'default', {
    width,
    height: height + extraHeight,
    devicePixelRatio: 2
  })
  try {
    chart.setOption(staticOption)
    return chart.getDataURL({ type: 'png', backgroundColor: '#fff' })
  } finally {
    chart.dispose()
  }
}
