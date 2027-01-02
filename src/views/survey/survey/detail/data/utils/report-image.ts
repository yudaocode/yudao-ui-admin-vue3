import type {
  SurveyQuestionStatRespVO,
  SurveyStatisticsEvaluationRespVO
} from '@/api/survey/statistics'

import echarts from '@/plugins/echarts'
import { isNumber } from '@/utils'
import {
  buildDimensionOption,
  buildHistogramOption,
  buildQuestionChart,
  buildQuestionTable,
  buildTrendOption,
  renderChartImage
} from '@/views/survey/utils'

const CHART_WIDTH = 680 // 图片宽度，单位像素
const MAX_CHART_HEIGHT = 860 // 单图不超过一页
const MAX_IMAGE_COUNT = 100 // 接口单次最多接收的图片数
const TREND_KEY = '$trend' // 回收趋势图的键
const EVALUATION_KEY = '$evaluation' // 测评汇总图的键

/** 统计报告图片的数据 */
interface ReportImageData {
  evaluation: SurveyStatisticsEvaluationRespVO // 测评统计
  hideEmpty: boolean // 是否隐藏没有人选的选项
  questions: SurveyQuestionStatRespVO[] // 分题统计
  trend: { count: number; name: string }[] // 回收趋势
}

/** 获取测评汇总图，优先展示维度得分率，没有维度时展示得分分布 */
function getEvaluationImage(data: SurveyStatisticsEvaluationRespVO): string {
  if (!data.count) {
    return ''
  }
  const dimensions = data.dimensions.filter((item) => isNumber(item.avgRate))
  if (dimensions.length > 0) {
    const option = buildDimensionOption(
      dimensions.map((item) => item.name),
      [{ name: '平均得分率', values: dimensions.map((item) => item.avgRate) }]
    )
    return renderChartImage(echarts, option, CHART_WIDTH, 300)
  }
  return data.histograms.length > 0
    ? renderChartImage(echarts, buildHistogramOption(data.histograms), CHART_WIDTH, 260)
    : ''
}

/** 获取单题统计图，级联题只展示第 1 级；没有图或没有可以展示的选项时返回空串 */
function getQuestionImage(stat: SurveyQuestionStatRespVO, hideEmpty: boolean): string {
  if (stat.answerCount === 0 || buildQuestionTable(stat, { hideEmpty })?.rows.length === 0) {
    return ''
  }
  const chart = buildQuestionChart(stat, { hideEmpty })
  return chart
    ? renderChartImage(echarts, chart.option, CHART_WIDTH, Math.min(chart.height, MAX_CHART_HEIGHT))
    : ''
}

/**
 * 构建统计报告 Word 的图片
 *
 * @returns 图片的 Data URL，键为 $trend、$evaluation 或题目标识；超出上限的题目只输出统计表
 */
export function buildReportImages(data: ReportImageData): Record<string, string> {
  const images: Record<string, string> = {}
  // 1. 回收趋势
  if (data.trend.length > 0) {
    const option = buildTrendOption(
      data.trend.map((item) => item.name),
      data.trend.map((item) => item.count)
    )
    images[TREND_KEY] = renderChartImage(echarts, option, CHART_WIDTH, 240)
  }
  // 2. 测评汇总
  const evaluationImage = getEvaluationImage(data.evaluation)
  if (evaluationImage) {
    images[EVALUATION_KEY] = evaluationImage
  }
  // 3. 分题统计
  for (const stat of data.questions) {
    if (Object.keys(images).length >= MAX_IMAGE_COUNT) {
      break
    }
    const image = getQuestionImage(stat, data.hideEmpty)
    if (image) {
      images[stat.questionKey] = image
    }
  }
  return images
}
