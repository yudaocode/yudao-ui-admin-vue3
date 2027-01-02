<!-- 打印模板：个人测评报告 -->
<script lang="ts" setup>
import type { SurveyAnswerDetailRespVO } from '@/api/survey/answer'
import type { SurveyEvaluationLevel } from '@/api/survey/types'

import echarts from '@/plugins/echarts'
import { isNumber } from '@/utils'
import { formatDate, formatDateTime } from '@/utils/date'
import { parseSchema } from '@/views/survey/components/schema'
import {
  buildDimensionOption,
  formatAnswerDuration,
  formatScoreRate,
  formatStatNumber,
  renderChartImage
} from '@/views/survey/utils'

defineOptions({ name: 'SurveyEvaluationReport' })
const props = defineProps<{
  answer: SurveyAnswerDetailRespVO // 答卷
  title: string // 问卷标题
}>()

const evaluation = computed(() => props.answer.evaluation)
const config = computed(() => parseSchema(props.answer.schema).evaluation)
const metas = computed(() => {
  const { anonymous, deptName, duration, endTime, id, userName } = props.answer
  if (anonymous) {
    return [{ label: '提交日期', value: formatDate(endTime) }]
  }
  return [
    { label: '答卷编号', value: String(id) },
    { label: '姓名', value: userName },
    { label: '部门', value: deptName },
    { label: '提交时间', value: formatDateTime(endTime) },
    { label: '作答用时', value: formatAnswerDuration(duration) }
  ].filter((item) => item.value)
})
const levelDescription = computed(() =>
  getLevelDescription(config.value?.levels, evaluation.value?.levelName)
)
const dimensions = computed(() =>
  (evaluation.value?.dimensions ?? []).map((item) => ({
    ...item,
    description: getLevelDescription(
      config.value?.dimensions?.find((dimension) => dimension.key === item.key)?.levels,
      item.levelName
    )
  }))
)
const chartImage = computed(() => {
  const items = dimensions.value.filter((item) => isNumber(item.rate))
  if (!items.length) {
    return ''
  }
  return renderChartImage(
    echarts,
    buildDimensionOption(
      items.map((item) => item.name),
      [{ name: '得分率', values: items.map((item) => item.rate) }]
    ),
    680,
    360
  )
})

/** 获取等级评语；答卷只保存等级名，按名称对应 */
function getLevelDescription(levels?: SurveyEvaluationLevel[], name?: string | null) {
  return levels?.find((item) => item.name === name)?.description ?? ''
}
</script>

<template>
  <article class="print-page">
    <header class="print-header">
      <h1>{{ title }}</h1>
      <p>测评报告</p>
    </header>
    <dl class="print-metas">
      <div v-for="item in metas" :key="item.label">
        <dt>{{ item.label }}</dt>
        <dd>{{ item.value }}</dd>
      </div>
    </dl>

    <template v-if="evaluation">
      <section class="print-score">
        <div>
          <strong>{{ formatStatNumber(evaluation.total) }}</strong>
          <span> / {{ formatStatNumber(evaluation.max) }} 分</span>
        </div>
        <div v-if="evaluation.levelName" class="print-score-level">{{ evaluation.levelName }}</div>
        <p v-if="levelDescription">{{ levelDescription }}</p>
      </section>
      <section v-if="dimensions.length" class="print-section print-block">
        <h2>维度得分</h2>
        <img v-if="chartImage" :src="chartImage" alt="维度得分率" />
      </section>
      <section v-if="dimensions.length" class="print-section">
        <table>
          <thead>
            <tr>
              <th>维度</th>
              <th>得分</th>
              <th>得分率</th>
              <th>等级</th>
              <th class="print-table-wide">评语</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in dimensions" :key="item.key">
              <td>{{ item.name }}</td>
              <td>{{ formatStatNumber(item.score) }}</td>
              <td>{{ formatScoreRate(item.rate) }}</td>
              <td>{{ item.levelName }}</td>
              <td>{{ item.description }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
    <p v-else class="print-note">这份答卷没有测评结果</p>
  </article>
</template>
