<!-- 单题统计卡片 -->
<script lang="ts" setup>
import type { SurveyQuestionStatRespVO } from '@/api/survey/statistics'
import type { DistributionChartType } from '@/views/survey/utils'

import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { getQuestionTypeMeta, SURVEY_MEMBER_TYPES } from '@/views/survey/components/schema'
import {
  buildQuestionChart,
  buildQuestionTable,
  getChartTypes,
  getDefaultChartType,
  getQuestionMetrics
} from '@/views/survey/utils'

import DataStatChart from './stat-chart.vue'
import DataStatTexts from './stat-texts.vue'
import DataStatWords from './stat-words.vue'

defineOptions({ name: 'SurveyDataStatCard' })
const props = defineProps<{
  channelCode?: string // 统计所用的渠道码，为空时为全部渠道
  hideEmpty: boolean // 是否隐藏没有人选的选项
  index: number // 序号，从 1 开始
  publicMode?: boolean // 是否用于免登录的公开报表，此时不展示作答明细，也不调用后台接口
  stat: SurveyQuestionStatRespVO
}>()

const CHART_TYPE_NAMES: Record<DistributionChartType, string> = {
  bar: '条形图',
  column: '柱形图',
  gauge: '仪表盘',
  pie: '饼图'
}

const chartType = ref(getDefaultChartType(props.stat))
const level = ref(0) // 级联层级

const chartTypes = computed(() => getChartTypes(props.stat))
const view = computed(() => ({
  chartType: chartType.value,
  hideEmpty: props.hideEmpty,
  level: level.value
}))
const chart = computed(() => buildQuestionChart(props.stat, view.value))
const table = computed(() => buildQuestionTable(props.stat, view.value))
const metrics = computed(() => getQuestionMetrics(props.stat))
const memberHidden = computed(
  () => props.publicMode && SURVEY_MEMBER_TYPES.includes(props.stat.type)
) // 公开报表不返回成员、部门的分布
const stacked = computed(() => props.stat.card === 'MATRIX' || props.stat.card === 'SORT') // 列数较多，图与表上下排列
</script>

<template>
  <section class="border border-[var(--el-border-color-lighter)] rounded-4px p-16px">
    <header class="mb-12px flex flex-wrap items-center gap-8px">
      <h3 class="m-0 min-w-0 break-words text-15px font-600">{{ index }}. {{ stat.title }}</h3>
      <ElTag type="info" size="small">{{ getQuestionTypeMeta(stat.type)?.name }}</ElTag>
      <ElTag v-if="stat.removed" type="warning" size="small">题目已删除</ElTag>
      <ElTag v-if="stat.statEnabled === false" type="info" size="small">公开报表已隐藏</ElTag>
      <span class="text-13px text-[var(--el-text-color-secondary)]">
        {{ stat.answerCount }} 人作答
      </span>
      <div v-if="stat.answerCount > 0" class="ml-auto flex items-center gap-8px">
        <ElSelect
          v-if="stat.levels && stat.levels.length > 1"
          v-model="level"
          size="small"
          aria-label="级联层级"
          class="!w-110px"
        >
          <ElOption
            v-for="(_, levelIndex) in stat.levels"
            :key="levelIndex"
            :label="`第 ${levelIndex + 1} 级`"
            :value="levelIndex"
          />
        </ElSelect>
        <ElRadioGroup
          v-if="chartTypes.length && !memberHidden"
          v-model="chartType"
          size="small"
          aria-label="图表类型"
        >
          <ElRadioButton v-for="type in chartTypes" :key="type" :value="type">
            {{ CHART_TYPE_NAMES[type] }}
          </ElRadioButton>
        </ElRadioGroup>
      </div>
    </header>

    <p v-if="stat.answerCount === 0" class="m-0 text-13px text-[var(--el-text-color-secondary)]">
      还没有人作答
    </p>
    <p v-else-if="memberHidden" class="m-0 text-13px text-[var(--el-text-color-secondary)]">
      公开报表不展示成员、部门明细
    </p>
    <template v-else>
      <dl v-if="metrics.length" class="m-0 mb-12px flex flex-wrap gap-x-32px gap-y-8px">
        <div v-for="item in metrics" :key="item.label">
          <dt class="text-12px text-[var(--el-text-color-secondary)]">{{ item.label }}</dt>
          <dd class="m-0 text-18px font-600">{{ item.value }}</dd>
        </div>
      </dl>
      <div
        v-if="chart && table"
        class="grid grid-cols-1 gap-16px"
        :class="{ 'md:grid-cols-2': !stacked }"
      >
        <DataStatChart
          class="min-w-0"
          :option="chart.option"
          :height="chart.height"
          :file-name="`${index}-${stat.title}`"
        />
        <ElTable :data="table.rows" size="small" max-height="420" class="min-w-0 self-start">
          <ElTableColumn
            v-for="(column, columnIndex) in table.columns"
            :key="`${column}-${columnIndex}`"
            :label="column"
            :min-width="columnIndex === 0 ? 160 : 100"
            :fixed="stacked && columnIndex === 0 ? 'left' : false"
            show-overflow-tooltip
          >
            <template #default="{ row }">
              {{ row.cells[columnIndex] }}
              <ElTag v-if="columnIndex === 0 && row.removed" type="info" size="small">已删除</ElTag>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>
      <template v-if="stat.card === 'LIST'">
        <DataStatTexts v-if="!publicMode" :stat="stat" :channel-code="channelCode" />
        <template v-else>
          <DataStatWords
            v-if="stat.words?.length"
            class="mb-12px"
            :words="stat.words"
            :color="stat.type === SurveyQuestionTypeEnum.COLOR"
          />
          <p class="m-0 text-13px text-[var(--el-text-color-secondary)]">
            公开报表不展示原始文本明细
          </p>
        </template>
      </template>
    </template>
  </section>
</template>
