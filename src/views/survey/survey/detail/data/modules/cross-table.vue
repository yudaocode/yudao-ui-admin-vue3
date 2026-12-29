<!-- 交叉分析的列联表 -->
<script lang="ts" setup>
import type { CrossChartType, CrossMetric } from '../utils'
import type { SurveyStatisticsCrossRespVO } from '@/api/survey/statistics'

import { formatRate } from '@/views/survey/utils'

import { buildCrossChartOption, getCrossChartWidth } from '../utils'
import DataStatChart from './stat-chart.vue'

type CrossRow = SurveyStatisticsCrossRespVO['rows'][number]

defineOptions({ name: 'SurveyDataCrossTable' })
const props = defineProps<{
  chartType: CrossChartType // 柱图的排列方式
  mode: CrossMetric // 单元格与柱图展示的指标
  table: SurveyStatisticsCrossRespVO
}>()

const chartOption = computed(() => buildCrossChartOption(props.table, props.mode, props.chartType))
const chartWidth = computed(() => getCrossChartWidth(props.table, props.chartType))
const maxCount = computed(() =>
  Math.max(0, ...props.table.rows.flatMap((row) => row.cells.map((cell) => cell.count)))
)

/** 获取单元格文案 */
function getCellText(row: CrossRow, index: number) {
  const cell = row.cells[index]
  if (!cell) {
    return ''
  }
  return props.mode === 'count' ? String(cell.count) : formatRate(cell[props.mode])
}

/** 获取热力底色，数量按全表最大值、占比按 100% 折算深浅 */
function getCellStyle(row: CrossRow, index: number) {
  const cell = row.cells[index]
  if (!cell) {
    return undefined
  }
  const ratio =
    props.mode === 'count' ? cell.count / (maxCount.value || 1) : (cell[props.mode] ?? 0)
  return {
    backgroundColor: `color-mix(in srgb, var(--el-color-primary) ${Math.round(ratio * 60)}%, transparent)`
  }
}
</script>

<template>
  <section class="border border-[var(--el-border-color-lighter)] rounded-4px p-16px">
    <h3 class="m-0 mb-8px text-15px font-600">
      {{ table.rowTitle }} × {{ table.colTitle }}
      <span class="ml-6px text-13px font-400 text-[var(--el-text-color-secondary)]">
        样本 {{ table.sampleCount }} 份
      </span>
    </h3>
    <!-- 柱图 -->
    <div class="mb-12px overflow-x-auto">
      <div :style="{ minWidth: `${chartWidth}px` }">
        <DataStatChart
          :key="`${chartType}-${chartWidth}`"
          :file-name="`${table.rowTitle} × ${table.colTitle}`"
          :height="320"
          :option="chartOption"
        />
      </div>
    </div>
    <!-- 列联表 -->
    <div class="overflow-auto">
      <table class="cross-table">
        <thead>
          <tr>
            <th class="is-sticky">{{ table.rowTitle }}</th>
            <th v-for="col in table.cols" :key="col.key">{{ col.label }}</th>
            <th>小计</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in table.rows" :key="row.key">
            <th class="is-sticky">{{ row.label }}</th>
            <td v-for="(col, index) in table.cols" :key="col.key" :style="getCellStyle(row, index)">
              {{ getCellText(row, index) }}
            </td>
            <td>{{ row.total }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.cross-table {
  min-width: 100%;
  font-size: 13px;
  border-collapse: separate;
  border-spacing: 0;

  th,
  td {
    min-width: 88px;
    padding: 8px 10px;
    text-align: center;
    border-right: 1px solid var(--el-border-color-lighter);
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  th {
    max-width: 220px;
    font-weight: 500;
    background: var(--el-fill-color-lighter);
  }

  thead th {
    border-top: 1px solid var(--el-border-color-lighter);
  }

  // 列较多时横向滚动，行变量列保持可见
  .is-sticky {
    position: sticky;
    left: 0;
    z-index: 1;
    min-width: 150px;
    text-align: left;
    background: var(--el-bg-color-page);
    border-left: 1px solid var(--el-border-color-lighter);
  }
}
</style>
