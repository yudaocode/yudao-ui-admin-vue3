<!-- TODO @芋艿：待评审 -->
<template>
  <!-- 使用概览：只统计当前用户 -->
  <div class="mb-12px mt-4px flex flex-wrap items-center gap-y-8px">
    <span class="text-16px font-600 text-[var(--el-text-color-primary)]">使用概览</span>
    <el-tag size="small" class="ml-10px">我的</el-tag>
    <span v-if="usage" class="ml-12px text-13px text-[var(--el-text-color-secondary)]">
      {{ formatDate(usage.beginTime, 'YYYY-MM-DD') }} 至
      {{ formatDate(usage.endTime, 'YYYY-MM-DD') }}
    </span>
    <div class="ml-auto flex items-center">
      <el-radio-group v-model="usageDays" @change="getUsage">
        <el-radio-button v-for="days in AI_HOME_USAGE_DAYS" :key="days" :value="days">
          近 {{ days }} 天
        </el-radio-button>
      </el-radio-group>
      <el-tooltip content="刷新" placement="top">
        <el-button class="ml-12px !px-8px" :loading="usageLoading" @click="getUsage">
          <Icon v-if="!usageLoading" icon="ep:refresh" />
        </el-button>
      </el-tooltip>
      <el-link
        v-if="usageAnalysisPath"
        type="primary"
        :underline="false"
        class="ml-16px"
        @click="push(usageAnalysisPath)"
      >
        用量分析 <Icon icon="ep:arrow-right" :size="12" />
      </el-link>
    </div>
  </div>
  <el-row v-loading="usageLoading" :gutter="16">
    <!-- 指标与消息趋势 -->
    <el-col :xs="24" :lg="16" class="mb-16px">
      <div class="ai-home-card h-full p-24px pt-20px">
        <el-empty
          v-if="usageError"
          :image-size="72"
          description="使用概览暂不可用，请稍后重试"
          class="min-h-300px"
        />
        <template v-else>
          <div class="grid grid-cols-2 gap-y-16px md:grid-cols-4">
            <div
              v-for="(metric, index) in usageMetrics"
              :key="metric.label"
              class="ai-home-metric min-w-0"
              :class="{ 'is-first': index === 0 }"
            >
              <div class="flex items-center text-13px text-[var(--el-text-color-secondary)]">
                {{ metric.label }}
                <el-tooltip :content="metric.help" placement="top">
                  <Icon icon="ep:question-filled" :size="13" class="ml-4px cursor-help" />
                </el-tooltip>
              </div>
              <div class="mt-6px truncate text-[var(--el-text-color-primary)]">
                <span class="text-26px font-600">{{ metric.value }}</span>
                <span
                  v-if="metric.unit"
                  class="ml-4px text-13px text-[var(--el-text-color-regular)]"
                >
                  {{ metric.unit }}
                </span>
              </div>
              <div class="mt-2px truncate text-12px text-[var(--el-text-color-secondary)]">
                {{ metric.tip }}
                <span
                  v-if="metric.delta"
                  :class="{
                    'text-[var(--el-color-success)]': metric.delta.startsWith('+'),
                    'text-[var(--el-color-danger)]': metric.delta.startsWith('-')
                  }"
                >
                  {{ metric.delta }}
                </span>
              </div>
            </div>
          </div>
          <el-divider class="!my-16px" />
          <div class="mb-4px flex items-center">
            <span class="text-14px font-600 text-[var(--el-text-color-primary)]">消息趋势</span>
            <span class="ml-10px text-12px text-[var(--el-text-color-secondary)]">
              每日会话消息数（条）
            </span>
          </div>
          <el-empty
            v-if="trendEmpty"
            :image-size="72"
            :description="`近 ${usageDays} 天暂无会话消息`"
            class="h-200px !p-0"
          />
          <Echart v-else :options="trendOptions" :height="200" />
        </template>
      </div>
    </el-col>

    <!-- Agent 消息占比 -->
    <el-col :xs="24" :lg="8" class="mb-16px">
      <div class="ai-home-card h-full p-24px pt-20px">
        <div class="mb-8px flex items-center">
          <span class="text-14px font-600 text-[var(--el-text-color-primary)]">Agent 消息占比</span>
          <span class="ml-auto text-12px text-[var(--el-text-color-secondary)]">
            近 {{ usageDays }} 天
          </span>
        </div>
        <el-empty
          v-if="usageError || agentShares.length === 0"
          :image-size="72"
          :description="usageError ? '暂不可用，请稍后重试' : `近 ${usageDays} 天暂无会话消息`"
          class="min-h-260px"
        />
        <template v-else>
          <Echart :options="shareOptions" :height="170" />
          <div class="mt-8px">
            <div
              v-for="share in agentShares"
              :key="share.key"
              class="flex items-center py-5px text-13px"
            >
              <span
                class="mr-8px h-8px w-8px shrink-0 rounded-full"
                :style="{ backgroundColor: share.color }"
              ></span>
              <span class="min-w-0 flex-1 truncate text-[var(--el-text-color-regular)]">
                {{ share.name }}
              </span>
              <span class="ml-8px shrink-0 font-500 text-[var(--el-text-color-primary)]">
                {{ share.messageCount.toLocaleString() }}
              </span>
              <span class="w-52px shrink-0 text-right text-[var(--el-text-color-secondary)]">
                {{ share.percent }}
              </span>
            </div>
          </div>
        </template>
      </div>
    </el-col>
  </el-row>
</template>

<script setup lang="ts">
import type { EChartsOption } from 'echarts'
import dayjs from 'dayjs'
import { formatDate } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import { UsageApi, UsageMy } from '@/api/ai/usage'
import { AI_HOME_USAGE_DAYS } from '@/views/ai/utils/constants'
import { CHART_COLORS, formatDelta, formatTokens, getAgentName } from '../utils'

/** AI 首页：我的使用概览 */
defineOptions({ name: 'AiHomeUsage' })

const router = useRouter() // 路由
const { push } = router

const SHARE_TOP_SIZE = 4 // Agent 消息占比单独展示的个数，其余合并为「其他」

const usageDays = ref(AI_HOME_USAGE_DAYS[0]) // 统计天数
const usageLoading = ref(false) // 使用概览的加载中
const usageError = ref(false) // 使用概览是否加载失败
const usage = ref<UsageMy>() // 使用概览

/** 用量分析入口：具备权限且菜单可访问时才展示 */
// TODO @AI：有这个权限就展示，不要额外考虑路由哈。过度了；
const usageAnalysisPath = (() => {
  if (!checkPermi(['ai:usage:query'])) {
    return undefined
  }
  const routes = router.getRoutes()
  const target =
    routes.find((item) => item.name === 'AiUsage') ||
    routes.find((item) => item.path.startsWith('/ai/') && item.path.endsWith('/usage'))
  return target?.path
})()

let usageRequestId = 0 // 请求序号：快速切换天数时丢弃过期的响应 TODO @AI：不要有这种噢；

/** 加载使用概览 */
const getUsage = async () => {
  const requestId = ++usageRequestId
  usageLoading.value = true
  try {
    const data = await UsageApi.getUsageMy(usageDays.value)
    if (requestId !== usageRequestId) {
      return
    }
    usage.value = data
    usageError.value = false
  } catch {
    if (requestId !== usageRequestId) {
      return
    }
    usage.value = undefined
    usageError.value = true
  } finally {
    if (requestId === usageRequestId) {
      usageLoading.value = false
    }
  }
}

/** 指标 */
const usageMetrics = computed(() => {
  const data = usage.value
  const days = usageDays.value
  const unknownCount = data?.unknownUsageCount || 0
  const agents = data?.agents || []
  return [
    {
      label: '会话数',
      help: '统计范围内产生对话请求的会话，按会话去重',
      value: (data?.sessionCount ?? 0).toLocaleString(),
      tip: `较前 ${days} 天`,
      delta: formatDelta(data?.sessionCount ?? 0, data?.previousSessionCount ?? 0, false)
    },
    {
      label: '消息数',
      help: '统计范围内的用户消息与助手消息合计',
      value: (data?.messageCount ?? 0).toLocaleString(),
      tip: `较前 ${days} 天`,
      delta: formatDelta(data?.messageCount ?? 0, data?.previousMessageCount ?? 0, true)
    },
    {
      label: 'Token 合计',
      help:
        '只累加对话请求中用量已知的部分' +
        (unknownCount > 0 ? `，另有 ${unknownCount} 次请求未取得用量` : ''),
      value: formatTokens(data?.totalTokens),
      tip: `输入 ${formatTokens(data?.inputTokens)} / 输出 ${formatTokens(data?.outputTokens)}`
    },
    {
      label: '使用 Agent',
      help: '统计范围内有消息的 Agent 个数',
      value: agents.length.toLocaleString(),
      unit: '个',
      tip: agents.length > 0 ? `最多：${getAgentName(agents[0].agentName)}` : '暂无使用记录'
    }
  ] as { label: string; help: string; value: string; unit?: string; tip: string; delta?: string }[]
})

/** 趋势是否为空 */
const trendEmpty = computed(
  () => !usage.value || usage.value.trends.every((item) => !item.messageCount)
)

/** 消息趋势 */
const trendOptions = computed<EChartsOption>(() => {
  const trends = usage.value?.trends || []
  const today = dayjs().format('YYYY-MM-DD')
  return {
    grid: { left: 8, right: 20, top: 16, bottom: 4, containLabel: true },
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        const trend = trends[params[0]?.dataIndex]
        return trend
          ? `${trend.time}<br/>消息数：${trend.messageCount} 条<br/>会话数：${trend.sessionCount} 个`
          : ''
      }
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trends.map((item) => (item.time === today ? '今天' : item.time.substring(5))),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#e4e7ed' } },
      axisLabel: { color: '#909399' }
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { color: '#909399' },
      splitLine: { lineStyle: { type: 'dashed', color: '#ebeef5' } }
    },
    series: [
      {
        name: '消息数',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: { color: CHART_COLORS[0] },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(64, 158, 255, 0.24)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.02)' }
            ]
          }
        },
        data: trends.map((item) => item.messageCount)
      }
    ]
  }
})

/** Agent 消息占比：前几个单独展示，其余合并为「其他」 */
const agentShares = computed(() => {
  const agents = usage.value?.agents || []
  const total = agents.reduce((sum, item) => sum + item.messageCount, 0)
  if (total <= 0) {
    return []
  }
  const top = agents.slice(0, SHARE_TOP_SIZE).map((item) => ({
    key: String(item.agentId),
    name: getAgentName(item.agentName),
    messageCount: item.messageCount
  }))
  const rest = agents.slice(SHARE_TOP_SIZE)
  if (rest.length > 0) {
    top.push({
      key: 'other',
      name: `其他 ${rest.length} 个`,
      messageCount: rest.reduce((sum, item) => sum + item.messageCount, 0)
    })
  }
  return top.map((item, index) => ({
    ...item,
    color: CHART_COLORS[index],
    percent: `${((item.messageCount / total) * 100).toFixed(1)}%`
  }))
})

/** Agent 消息占比环图 */
const shareOptions = computed<EChartsOption>(() => {
  const shares = agentShares.value
  const total = shares.reduce((sum, item) => sum + item.messageCount, 0)
  return {
    tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 条（{d}%）' },
    title: {
      text: total.toLocaleString(),
      subtext: '条消息',
      left: 'center',
      top: '36%',
      textStyle: { fontSize: 22, fontWeight: 600, color: '#303133' },
      subtextStyle: { fontSize: 12, color: '#909399' },
      itemGap: 4
    },
    series: [
      {
        type: 'pie',
        radius: ['66%', '90%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: false,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        data: shares.map((item) => ({
          name: item.name,
          value: item.messageCount,
          itemStyle: { color: item.color }
        }))
      }
    ]
  }
})

defineExpose({ getUsage }) // 提供刷新方法，首页加载与再次激活时调用
</script>

<style lang="scss" scoped>
.ai-home-metric {
  padding-left: 20px;
  border-left: 1px solid var(--el-border-color-lighter);

  // 窄屏两列排布：每行第一个不要分隔线
  @media (width <= 767.9px) {
    &:nth-child(odd) {
      padding-left: 0;
      border-left: none;
    }
  }

  &.is-first {
    padding-left: 0;
    border-left: none;
  }
}
</style>
