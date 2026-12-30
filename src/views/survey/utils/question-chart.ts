import type { EChartsOption } from 'echarts'

import type { SurveyQuestionStatRespVO, SurveyOptionStatVO } from '@/api/survey/statistics'

import type { DistributionChartType, DistributionItem } from './chart'

import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { SURVEY_MULTI_CHOICE_TYPES } from '@/views/survey/components/schema'

import {
  buildDistributionOption,
  buildGroupBarOption,
  buildNpsGaugeOption,
  buildStackOption,
  getBarChartHeight
} from './chart'
import { formatRate, formatStatNumber } from './number'

/** 题目统计的展示选项 */
export interface QuestionStatView {
  chartType?: DistributionChartType // 分布图类型
  hideEmpty?: boolean // 是否隐藏没有人选的选项
  level?: number // 级联层级，从 0 开始
}

/** 题目统计图 */
interface QuestionChart {
  height: number // 高度，单位像素
  option: EChartsOption // 图表配置
}

/** 题目统计表，第一列为名称 */
export interface QuestionTable {
  columns: string[] // 列标题
  rows: { cells: string[]; removed: boolean }[] // 行，removed 表示选项或行已删除
}

const AVG_MATRIX_TYPES: string[] = [
  SurveyQuestionTypeEnum.MATRIX_SLIDER,
  SurveyQuestionTypeEnum.MATRIX_NUMBER
] // 分值过于分散，只比较均分
const COLUMN_CHART_HEIGHT = 300

/** 是否可多选，占比之和会超过 100%；最新版本是单选时，历史版本仍可能是多选 */
function isMultipleStat(stat: SurveyQuestionStatRespVO): boolean {
  return (
    !!stat.multiple ||
    stat.type === SurveyQuestionTypeEnum.MATRIX_CHECKBOX ||
    SURVEY_MULTI_CHOICE_TYPES.includes(stat.type)
  )
}

/** 获取可切换的分布图类型；可多选的题不能用饼图 */
export function getChartTypes(stat: SurveyQuestionStatRespVO): DistributionChartType[] {
  if (stat.card !== 'CHOICE' && stat.card !== 'SCORE') {
    return []
  }
  if (stat.type === SurveyQuestionTypeEnum.NPS) {
    return ['gauge', 'column', 'bar', 'pie']
  }
  return isMultipleStat(stat) ? ['bar', 'column'] : ['bar', 'column', 'pie']
}

/** 获取默认的分布图类型 */
export function getDefaultChartType(stat: SurveyQuestionStatRespVO): DistributionChartType {
  if (stat.type === SurveyQuestionTypeEnum.NPS) {
    return 'gauge'
  }
  return stat.card === 'SCORE' ? 'column' : 'bar'
}

/** 已删除的选项、行在图中以文字标识 */
function getName(item: { label: string; removed?: boolean }) {
  return item.removed ? `${item.label}（已删除）` : item.label
}

/** 获取选择题的选项分布，级联题取指定层级 */
function getOptions(stat: SurveyQuestionStatRespVO, view: QuestionStatView): SurveyOptionStatVO[] {
  const options = stat.levels ? (stat.levels[view.level ?? 0] ?? []) : (stat.options ?? [])
  return view.hideEmpty ? options.filter((item) => item.count > 0) : options
}

/** 获取选择题、评分题的分布 */
function getDistribution(
  stat: SurveyQuestionStatRespVO,
  view: QuestionStatView
): DistributionItem[] {
  if (stat.card === 'SCORE') {
    return (stat.score?.distributions ?? [])
      .filter((item) => !view.hideEmpty || item.count > 0)
      .map((item) => ({
        name: `${formatStatNumber(item.value)} 分`,
        count: item.count,
        rate: item.rate
      }))
  }
  return getOptions(stat, view).map((item) => ({
    name: getName(item),
    count: item.count,
    rate: item.rate
  }))
}

/** 获取矩阵各行出现过的列；矩阵下拉各列的选项可能不同，取并集 */
function getMatrixCells(stat: SurveyQuestionStatRespVO, hideEmpty?: boolean): SurveyOptionStatVO[] {
  const cells = new Map<string, SurveyOptionStatVO>()
  for (const cell of stat.matrix?.rows.flatMap((row) => row.cells) ?? []) {
    if (!cells.has(cell.key) && (!hideEmpty || cell.count > 0)) {
      cells.set(cell.key, cell)
    }
  }
  return [...cells.values()]
}

/** 构建矩阵图 */
function buildMatrixChart(stat: SurveyQuestionStatRespVO, view: QuestionStatView): QuestionChart {
  const rows = stat.matrix?.rows ?? []
  const names = rows.map(getName)
  if (AVG_MATRIX_TYPES.includes(stat.type)) {
    return {
      height: getBarChartHeight(rows.length),
      option: buildGroupBarOption(names, [{ name: '均分', values: rows.map((row) => row.avg) }])
    }
  }
  const series = getMatrixCells(stat, view.hideEmpty).map((col) => ({
    name: getName(col),
    values: rows.map((row) => row.cells.find((cell) => cell.key === col.key)?.rate ?? null)
  }))
  if (isMultipleStat(stat)) {
    return {
      height: getBarChartHeight(rows.length, series.length),
      option: buildGroupBarOption(names, series, formatRate, 1)
    }
  }
  return {
    height: getBarChartHeight(rows.length),
    option: buildStackOption(names, series)
  }
}

/** 按综合得分从高到低排列 */
function getSortItems(stat: SurveyQuestionStatRespVO) {
  return [...(stat.sorts ?? [])].sort((a, b) => b.score - a.score)
}

/** 构建题目统计图；数字与文本类没有图 */
export function buildQuestionChart(
  stat: SurveyQuestionStatRespVO,
  view: QuestionStatView = {}
): QuestionChart | undefined {
  switch (stat.card) {
    case 'CHOICE':
    case 'SCORE': {
      // 已选的图类型可能不再适用，如饼图不能用于可多选的题
      const type =
        view.chartType && getChartTypes(stat).includes(view.chartType)
          ? view.chartType
          : getDefaultChartType(stat)
      if (type === 'gauge') {
        return {
          height: COLUMN_CHART_HEIGHT,
          option: buildNpsGaugeOption(stat.score?.nps)
        }
      }
      const items = getDistribution(stat, view)
      return {
        height: type === 'bar' ? getBarChartHeight(items.length) : COLUMN_CHART_HEIGHT,
        option: buildDistributionOption(items, type)
      }
    }
    case 'MATRIX':
      return buildMatrixChart(stat, view)
    case 'SORT': {
      const items = getSortItems(stat)
      return {
        height: getBarChartHeight(items.length),
        option: buildGroupBarOption(items.map(getName), [
          {
            name: stat.type === SurveyQuestionTypeEnum.PROPORTION ? '平均比重' : '综合得分',
            values: items.map((item) => item.score)
          }
        ])
      }
    }
    default:
      return undefined
  }
}

/** 构建矩阵表，单元格为「数量（占比）」 */
function buildMatrixTable(stat: SurveyQuestionStatRespVO, view: QuestionStatView): QuestionTable {
  const rows = stat.matrix?.rows ?? []
  const cols = AVG_MATRIX_TYPES.includes(stat.type) ? [] : getMatrixCells(stat, view.hideEmpty)
  const hasAvg = rows.some((row) => formatStatNumber(row.avg) !== '')
  return {
    columns: ['行', ...cols.map(getName), '作答数', ...(hasAvg ? ['均分'] : [])],
    rows: rows.map((row) => ({
      removed: row.removed,
      cells: [
        row.label,
        ...cols.map((col) => {
          const cell = row.cells.find((item) => item.key === col.key)
          return cell ? `${cell.count}（${formatRate(cell.rate)}）` : ''
        }),
        String(row.answerCount),
        ...(hasAvg ? [formatStatNumber(row.avg)] : [])
      ]
    }))
  }
}

/** 构建排序表 */
function buildSortTable(stat: SurveyQuestionStatRespVO): QuestionTable {
  const items = getSortItems(stat)
  if (stat.type === SurveyQuestionTypeEnum.PROPORTION) {
    return {
      columns: ['选项', '平均比重'],
      rows: items.map((item) => ({
        removed: item.removed,
        cells: [item.label, formatStatNumber(item.score)]
      }))
    }
  }
  const rankCount = Math.max(0, ...items.map((item) => item.ranks.length))
  return {
    columns: [
      '选项',
      '综合得分',
      '平均名次',
      ...Array.from({ length: rankCount }, (_, index) => `第 ${index + 1} 名`)
    ],
    rows: items.map((item) => ({
      removed: item.removed,
      cells: [
        item.label,
        formatStatNumber(item.score),
        formatStatNumber(item.avgRank),
        ...Array.from({ length: rankCount }, (_, index) => String(item.ranks[index] ?? 0))
      ]
    }))
  }
}

/** 构建题目统计表；数字与文本类没有表 */
export function buildQuestionTable(
  stat: SurveyQuestionStatRespVO,
  view: QuestionStatView = {}
): QuestionTable | undefined {
  switch (stat.card) {
    case 'CHOICE':
      return {
        columns: ['选项', '数量', '占比'],
        rows: getOptions(stat, view).map((item) => ({
          removed: !!item.removed,
          cells: [item.label, String(item.count), formatRate(item.rate)]
        }))
      }
    case 'SCORE':
      return {
        columns: ['分值', '数量', '占比'],
        rows: getDistribution(stat, view).map((item) => ({
          removed: false,
          cells: [item.name, String(item.count), formatRate(item.rate)]
        }))
      }
    case 'MATRIX':
      return buildMatrixTable(stat, view)
    case 'SORT':
      return buildSortTable(stat)
    default:
      return undefined
  }
}

/** 获取 NPS 人群的名称与分值范围；没有对应分值时只展示名称 */
function getNpsGroupLabel(name: string, min: number, max: number): string {
  if (min > max) {
    return name
  }
  return min === max ? `${name}（${min} 分）` : `${name}（${min}~${max} 分）`
}

/** 获取评分题、数字题的指标 */
export function getQuestionMetrics(
  stat: SurveyQuestionStatRespVO
): { label: string; value: string }[] {
  if (stat.score) {
    const { avg, detractors, median, nps, passives, promoters, stdDev } = stat.score
    const metrics = [
      { label: '均分', value: formatStatNumber(avg) },
      { label: '中位数', value: formatStatNumber(median) },
      { label: '标准差', value: formatStatNumber(stdDev) }
    ]
    if (stat.type !== SurveyQuestionTypeEnum.NPS) {
      return metrics
    }
    const promoterMin = stat.score.promoterMin ?? 9
    const detractorMax = stat.score.detractorMax ?? 6
    const values = stat.score.distributions.map((item) => item.value)
    const min = values.length > 0 ? Math.min(...values) : 0
    const max = values.length > 0 ? Math.max(...values) : 10
    return [
      { label: 'NPS', value: formatStatNumber(nps) },
      {
        label: getNpsGroupLabel('推荐者', promoterMin, max),
        value: formatStatNumber(promoters)
      },
      {
        label: getNpsGroupLabel('中立者', detractorMax + 1, promoterMin - 1),
        value: formatStatNumber(passives)
      },
      {
        label: getNpsGroupLabel('贬损者', min, detractorMax),
        value: formatStatNumber(detractors)
      },
      ...metrics
    ]
  }
  if (stat.number) {
    const { avg, max, min, sum } = stat.number
    return [
      { label: '平均值', value: formatStatNumber(avg) },
      { label: '最小值', value: formatStatNumber(min) },
      { label: '最大值', value: formatStatNumber(max) },
      { label: '合计', value: formatStatNumber(sum) }
    ]
  }
  return []
}
