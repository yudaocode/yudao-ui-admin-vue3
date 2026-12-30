<!-- 数据：交叉分析 -->
<script lang="ts" setup>
import type { CrossAxisOption, CrossChartType, CrossMetric } from '../utils'
import type { SurveyStatisticsCrossRespVO } from '@/api/survey/statistics'

import { getSurveyStatisticsCross } from '@/api/survey/statistics'
import { SurveySystemKeyEnum } from '@/utils/constants'

import { useDataContext } from '../use-data-context'
import { getCrossAxisOptions, isCrossAxisDisabled } from '../utils'
import DataCrossTable from './cross-table.vue'

defineOptions({ name: 'SurveyDataCross' })

const { anonymous, evaluationEnabled, questions, surveyId } = useDataContext()

const loading = ref(false)
const failed = ref(false)
const rowKey = ref<string>()
const columnKey = ref<string>()
const mode = ref<CrossMetric>('rowRate')
const chartType = ref<CrossChartType>('stack')
const result = ref<SurveyStatisticsCrossRespVO>()

const systemOptions = computed<CrossAxisOption[]>(() => [
  // 匿名答卷不展示渠道与部门
  ...(anonymous.value
    ? []
    : [
        { value: SurveySystemKeyEnum.CHANNEL, label: '渠道', removed: false },
        { value: SurveySystemKeyEnum.DEPT, label: '部门', removed: false }
      ]),
  ...(evaluationEnabled.value
    ? [{ value: SurveySystemKeyEnum.LEVEL, label: '测评等级', removed: false }]
    : [])
])
const optionGroups = computed(() =>
  [
    { label: '题目', options: questions.value.flatMap(getCrossAxisOptions) },
    { label: '答卷属性', options: systemOptions.value }
  ].filter((item) => item.options.length > 0)
)

/** 查询 */
async function handleQuery() {
  if (!rowKey.value || !columnKey.value) {
    return
  }
  loading.value = true
  failed.value = false
  try {
    result.value = await getSurveyStatisticsCross({
      surveyId: surveyId.value,
      rowKey: rowKey.value,
      columnKey: columnKey.value
    })
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 交换行变量与列变量 */
function handleSwap() {
  const oldRowKey = rowKey.value
  rowKey.value = columnKey.value
  columnKey.value = oldRowKey
}
</script>

<template>
  <div class="p-16px">
    <!-- 变量 -->
    <div class="mb-16px flex flex-wrap items-end gap-12px">
      <div class="min-w-260px flex-1">
        <span class="mb-4px block text-13px">行变量</span>
        <ElSelect
          v-model="rowKey"
          clearable
          filterable
          placeholder="如性别、部门"
          aria-label="行变量"
        >
          <ElOptionGroup v-for="group in optionGroups" :key="group.label" :label="group.label">
            <ElOption
              v-for="item in group.options"
              :key="item.value"
              :label="item.removed ? `${item.label}（已删除）` : item.label"
              :value="item.value"
              :disabled="isCrossAxisDisabled(item.value, columnKey)"
            />
          </ElOptionGroup>
        </ElSelect>
      </div>
      <ElButton
        title="交换行变量与列变量"
        aria-label="交换行变量与列变量"
        :disabled="!rowKey && !columnKey"
        @click="handleSwap"
      >
        <Icon icon="ep:switch" />
      </ElButton>
      <div class="min-w-260px flex-1">
        <span class="mb-4px block text-13px">列变量</span>
        <ElSelect
          v-model="columnKey"
          clearable
          filterable
          placeholder="需要比较的题目"
          aria-label="列变量"
        >
          <ElOptionGroup v-for="group in optionGroups" :key="group.label" :label="group.label">
            <ElOption
              v-for="item in group.options"
              :key="item.value"
              :label="item.removed ? `${item.label}（已删除）` : item.label"
              :value="item.value"
              :disabled="isCrossAxisDisabled(item.value, rowKey)"
            />
          </ElOptionGroup>
        </ElSelect>
      </div>
      <ElButton
        type="primary"
        :loading="loading"
        :disabled="!rowKey || !columnKey"
        @click="handleQuery"
      >
        开始分析
      </ElButton>
    </div>
    <p class="mb-16px mt-0 text-12px text-[var(--el-text-color-secondary)]">
      支持选择、评分、级联与矩阵题的单行，两个变量不能是同一道题；有效答卷超过 10 万份或单元格超过
      3000 个时不能分析
      <template v-if="anonymous">；匿名问卷不提供渠道与部门维度</template>
    </p>

    <!-- 结果 -->
    <div v-loading="loading" class="min-h-240px">
      <ElResult
        v-if="failed"
        icon="error"
        title="分析失败"
        sub-title="可能是单元格过多或查询过于频繁，请更换变量或稍后重试"
      >
        <template #extra><ElButton @click="handleQuery">重试</ElButton></template>
      </ElResult>
      <ElEmpty v-else-if="!result" description="选择变量后开始分析" />
      <ElEmpty v-else-if="result.sampleCount === 0" description="没有同时回答两个变量的答卷" />
      <template v-else>
        <div class="mb-12px flex flex-wrap items-center gap-12px">
          <ElRadioGroup v-model="mode" size="small" aria-label="展示指标">
            <ElRadioButton value="count">数量</ElRadioButton>
            <ElRadioButton value="rowRate">行百分比</ElRadioButton>
            <ElRadioButton value="colRate">列百分比</ElRadioButton>
          </ElRadioGroup>
          <ElRadioGroup v-model="chartType" size="small" aria-label="柱图样式">
            <ElRadioButton value="stack">堆叠柱图</ElRadioButton>
            <ElRadioButton value="group">分组柱图</ElRadioButton>
          </ElRadioGroup>
        </div>
        <DataCrossTable :table="result" :mode="mode" :chart-type="chartType" />
      </template>
    </div>
  </div>
</template>
