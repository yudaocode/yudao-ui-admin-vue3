<!-- 打印模板：统计报告 -->
<script lang="ts" setup>
import type { SurveyQuestionStatRespVO } from '@/api/survey/statistics'
import type { QuestionStatView, QuestionTable } from '@/views/survey/utils'

import type { StatisticPrintData } from '../types'

import echarts from '@/plugins/echarts'
import { isNumber } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { getQuestionTypeMeta, SURVEY_MEMBER_TYPES } from '@/views/survey/components/schema'
import {
  buildDimensionOption,
  buildHistogramOption,
  buildQuestionChart,
  buildQuestionTable,
  buildTrendOption,
  formatAnswerDuration,
  formatRate,
  formatScoreRate,
  formatStatNumber,
  getQuestionMetrics,
  renderChartImage
} from '@/views/survey/utils'

/** 题目的一组图表与表格，级联题每级一组 */
interface QuestionSection {
  empty?: boolean // 是否没有可以展示的选项
  image?: string // 统计图
  table?: QuestionTable // 统计表
  title?: string // 层级名称，只有一组时为空
}

defineOptions({ name: 'SurveyStatisticReport' })
const props = defineProps<{
  data: StatisticPrintData // 打印数据
}>()

const CHART_WIDTH = 680 // A4 版心宽度
const MAX_CHART_HEIGHT = 860 // 单图不超过一页，否则会被分页截断

const printTime = formatDateTime(new Date())

const overviewItems = computed(() => {
  const { overview } = props.data
  return [
    { label: '有效答卷', value: String(overview.answerCount) },
    { label: '今日新增', value: String(overview.todayCount) },
    { label: '浏览量', value: String(overview.viewCount) },
    { label: '回收率', value: formatRate(overview.recoveryRate) },
    { label: '平均用时', value: formatAnswerDuration(overview.avgDuration) },
    { label: '作废', value: String(overview.invalidCount) },
    { label: '甄别', value: String(overview.screenedCount) }
  ]
})
const distributions = computed(() => {
  const { channels, devices } = props.data.overview
  return [
    { title: '渠道分布', items: channels },
    { title: '设备分布', items: devices ?? [] }
  ].filter((item) => item.items.length > 0)
})
const trendImage = computed(() => {
  const { trend } = props.data
  if (!trend.length) {
    return ''
  }
  return renderChartImage(
    echarts,
    buildTrendOption(
      trend.map((item) => item.name),
      trend.map((item) => item.count)
    ),
    CHART_WIDTH,
    240
  )
})
const questions = computed(() =>
  props.data.questions.map((stat) => ({
    stat,
    sections: getSections(stat),
    metrics: stat.answerCount > 0 ? getQuestionMetrics(stat) : []
  }))
)
const evaluation = computed(() => {
  const data = props.data.evaluation
  if (!data?.count) {
    return undefined
  }
  const dimensions = data.dimensions
  const chartDimensions = dimensions.filter((item) => isNumber(item.avgRate))
  return {
    metrics: [
      { label: '参评人数', value: String(data.count) },
      { label: '平均分', value: formatStatNumber(data.avg) },
      { label: '中位数', value: formatStatNumber(data.median) },
      { label: '最高分', value: formatStatNumber(data.max) },
      { label: '最低分', value: formatStatNumber(data.min) }
    ],
    levels: data.levels,
    dimensions,
    histogram: data.histograms?.length
      ? renderChartImage(echarts, buildHistogramOption(data.histograms), CHART_WIDTH, 260)
      : '',
    radar: chartDimensions.length
      ? renderChartImage(
          echarts,
          buildDimensionOption(
            chartDimensions.map((item) => item.name),
            [{ name: '平均得分率', values: chartDimensions.map((item) => item.avgRate) }]
          ),
          CHART_WIDTH,
          300
        )
      : ''
  }
})

/** 获取题目的图表与表格，级联题逐级输出；没有人作答时只有一组空内容，用于展示标题 */
function getSections(stat: SurveyQuestionStatRespVO): QuestionSection[] {
  if (stat.answerCount === 0) {
    return [{}]
  }
  const levelCount = stat.levels?.length ?? 0
  return Array.from({ length: Math.max(1, levelCount) }, (_, level) => {
    const view = { hideEmpty: props.data.hideEmpty, level }
    const title = levelCount > 1 ? `第 ${level + 1} 级` : ''
    const table = buildQuestionTable(stat, view)
    if (table?.rows.length === 0) {
      return {
        empty: true,
        title
      }
    }
    return {
      image: getChartImage(stat, view),
      table,
      title
    }
  })
}

/** 题目统计图转图片 */
function getChartImage(stat: SurveyQuestionStatRespVO, view: QuestionStatView) {
  const chart = buildQuestionChart(stat, view)
  return chart
    ? renderChartImage(echarts, chart.option, CHART_WIDTH, Math.min(chart.height, MAX_CHART_HEIGHT))
    : ''
}

/** 获取名称列的宽度，列数较多时让出空间，其余列平分 */
function getNameColumnWidth(table: QuestionTable) {
  return table.columns.length > 4 ? '22%' : '46%'
}

/** 计算分项占比 */
function getItemRate(count: number, items: { count: number }[]) {
  const total = items.reduce((sum, item) => sum + item.count, 0)
  return total ? formatRate(count / total) : ''
}
</script>

<template>
  <article class="print-page">
    <header class="print-header">
      <h1>{{ data.title }}</h1>
      <p>统计报告 · 生成时间 {{ printTime }}</p>
    </header>

    <!-- 概览 -->
    <section class="print-section">
      <h2>回收概览</h2>
      <dl class="print-metrics">
        <div v-for="item in overviewItems" :key="item.label">
          <dt>{{ item.label }}</dt>
          <dd>{{ item.value }}</dd>
        </div>
      </dl>
    </section>
    <section v-if="trendImage" class="print-section print-block">
      <h2>{{ data.trendTitle }}</h2>
      <img :src="trendImage" alt="回收趋势" />
    </section>
    <section v-for="group in distributions" :key="group.title" class="print-section print-block">
      <h2>{{ group.title }}</h2>
      <table>
        <thead>
          <tr><th>名称</th><th>数量</th><th>占比</th></tr>
        </thead>
        <tbody>
          <tr v-for="item in group.items" :key="item.code">
            <td>{{ item.name }}</td>
            <td>{{ item.count }}</td>
            <td>{{ getItemRate(item.count, group.items) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 测评 -->
    <section v-if="evaluation" class="print-section">
      <h2>测评结果</h2>
      <dl class="print-metrics">
        <div v-for="item in evaluation.metrics" :key="item.label">
          <dt>{{ item.label }}</dt>
          <dd>{{ item.value }}</dd>
        </div>
      </dl>
      <div v-if="evaluation.histogram" class="print-block">
        <h3>得分分布</h3>
        <img :src="evaluation.histogram" alt="得分分布" />
      </div>
      <div v-if="evaluation.levels.length" class="print-block">
        <h3>等级分布</h3>
        <table>
          <thead>
            <tr><th>等级</th><th>人数</th><th>占比</th></tr>
          </thead>
          <tbody>
            <tr v-for="item in evaluation.levels" :key="item.key">
              <td>{{ item.name }}</td>
              <td>{{ item.count }}</td>
              <td>{{ formatRate(item.rate) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <template v-if="evaluation.dimensions.length">
        <div class="print-block">
          <h3>维度得分</h3>
          <img v-if="evaluation.radar" :src="evaluation.radar" alt="维度得分率" />
        </div>
        <table>
          <thead>
            <tr><th>维度</th><th>平均得分</th><th>平均得分率</th></tr>
          </thead>
          <tbody>
            <tr v-for="item in evaluation.dimensions" :key="item.key">
              <td>{{ item.name }}</td>
              <td>{{ formatStatNumber(item.avgScore) }}</td>
              <td>{{ formatScoreRate(item.avgRate) }}</td>
            </tr>
          </tbody>
        </table>
      </template>
    </section>

    <!-- 分题统计 -->
    <section class="print-section">
      <h2>分题统计</h2>
      <div v-for="(item, index) in questions" :key="item.stat.questionKey" class="print-question">
        <template v-for="(section, sectionIndex) in item.sections" :key="sectionIndex">
          <div class="print-block">
            <template v-if="sectionIndex === 0">
              <h3>
                {{ index + 1 }}. {{ item.stat.title }}
                <small>
                  {{ getQuestionTypeMeta(item.stat.type)?.name }} ·
                  {{ item.stat.answerCount }} 人作答
                  <template v-if="item.stat.removed"> · 题目已删除</template>
                </small>
              </h3>
              <dl v-if="item.metrics.length" class="print-metrics">
                <div v-for="metric in item.metrics" :key="metric.label">
                  <dt>{{ metric.label }}</dt>
                  <dd>{{ metric.value }}</dd>
                </div>
              </dl>
            </template>
            <h4 v-if="section.title">{{ section.title }}</h4>
            <img v-if="section.image" :src="section.image" :alt="item.stat.title" />
            <p v-if="section.empty" class="print-note">
              {{
                SURVEY_MEMBER_TYPES.includes(item.stat.type)
                  ? '公开报表不展示成员、部门明细'
                  : '没有人选择'
              }}
            </p>
          </div>
          <table v-if="section.table" class="print-table--fixed">
            <colgroup>
              <col :style="{ width: getNameColumnWidth(section.table) }" />
              <col v-for="columnIndex in section.table.columns.length - 1" :key="columnIndex" />
            </colgroup>
            <thead>
              <tr>
                <th v-for="(column, columnIndex) in section.table.columns" :key="columnIndex">
                  {{ column }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, rowIndex) in section.table.rows" :key="rowIndex">
                <td v-for="(cell, cellIndex) in row.cells" :key="cellIndex">
                  {{ cell }}<template v-if="cellIndex === 0 && row.removed">（已删除）</template>
                </td>
              </tr>
            </tbody>
          </table>
        </template>
        <template v-if="item.stat.texts?.length">
          <p class="print-note">最近 {{ item.stat.texts.length }} 条作答</p>
          <ol class="print-texts">
            <li v-for="(text, textIndex) in item.stat.texts" :key="textIndex">{{ text.value }}</li>
          </ol>
        </template>
        <p v-if="item.stat.answerCount === 0" class="print-note">还没有人作答</p>
      </div>
      <p v-if="questions.length === 0" class="print-note">没有可以统计的题目</p>
    </section>
  </article>
</template>
