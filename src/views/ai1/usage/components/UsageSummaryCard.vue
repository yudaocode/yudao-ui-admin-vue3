<template>
  <!-- 汇总：12 张卡在同一 el-row 流式排列，大屏 4 列、中屏 3 列、小屏 2 列都能整行排满 -->
  <el-alert
    v-if="error"
    type="warning"
    :closable="false"
    show-icon
    class="mb-12px"
    title="汇总暂不可用，请稍后重试"
  />
  <el-row v-loading="loading" :gutter="16" class="mb-8px">
    <el-col v-for="card in cards" :key="card.label" :xs="12" :sm="8" :lg="6">
      <el-card shadow="never" class="mb-8px">
        <div class="flex items-center text-13px text-[var(--el-text-color-secondary)]">
          {{ card.label }}
          <el-tooltip :content="card.description" placement="top">
            <Icon icon="ep:info-filled" :size="12" class="ml-4px cursor-help" />
          </el-tooltip>
        </div>
        <div class="mt-6px text-22px font-bold">{{ card.value }}</div>
        <div class="mt-4px truncate text-12px text-[var(--el-text-color-secondary)]">
          {{ card.tip }}
        </div>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup lang="ts">
import { UsageApi, UsageQuery, UsageSummary } from '@/api/ai1/usage'
import {
  formatUsageCacheCoverage,
  formatUsageCount,
  formatUsageDuration,
  formatUsageRate,
  formatUsageTokens
} from '@/views/ai1/utils/format'

/** AI 用量分析：汇总 */
defineOptions({ name: 'AiUsageSummaryCard' })

const props = defineProps<{
  queryParams: UsageQuery // 搜索条件
}>()

const loading = ref(false) // 加载中
const error = ref(false) // 是否加载失败
const summary = ref<UsageSummary>() // 汇总数据

/** 指标卡：使用规模、请求、Token 各 4 张 */
const cards = computed<{ label: string; value: string; tip: string; description: string }[]>(
  () => {
    const s = summary.value
    return [
      // 使用规模
      {
        label: '活跃 Agent',
        value: formatUsageCount(s?.activeAgentCount),
        tip: '产生对话请求的 Agent',
        description: '筛选内产生对话请求且 Agent 非空，按 Agent 去重'
      },
      {
        label: '活跃用户',
        value: formatUsageCount(s?.activeUserCount),
        tip: '产生模型请求的用户',
        description: '按请求用户编号去重'
      },
      {
        label: '会话数',
        value: formatUsageCount(s?.sessionCount),
        tip: '产生模型请求的会话',
        description: '按请求会话编号去重（非空）'
      },
      {
        label: '消息数',
        value: formatUsageCount(s?.messageCount),
        tip: '用户 + 助手消息',
        description: '用户与助手消息合计，与模型请求数不等价'
      },
      // 请求
      {
        label: '请求数',
        value: formatUsageCount(s?.requestCount),
        tip: `成功 ${formatUsageCount(s?.successCount)} · 失败 ${formatUsageCount(s?.failCount)} · 取消 ${formatUsageCount(s?.cancelCount)}`,
        description: '成功、失败、取消合计'
      },
      {
        label: '成功率',
        value: s?.requestCount ? formatUsageRate((s.successCount / s.requestCount) * 100) : '-',
        tip: `成功 ${formatUsageCount(s?.successCount)} ÷ 请求 ${formatUsageCount(s?.requestCount)}`,
        description: '成功 ÷ 请求数（含失败、取消）'
      },
      {
        label: '成功平均响应',
        value: formatUsageDuration(s?.avgDuration),
        tip: '仅统计成功请求耗时',
        description: '只取成功请求的平均耗时'
      },
      {
        label: '用量未知',
        value: s ? `${formatUsageCount(s.unknownUsageCount)} 条` : '-',
        tip: '输入或输出 Token 缺失',
        description: '输入或输出 Token 缺失的请求，无完整总量；未知不等于 0'
      },
      // Token
      {
        label: '输入 Token',
        value: formatUsageTokens(s?.inputTokens),
        tip: '已返回输入 Token 的请求求和',
        description: '按请求的输入 Token 非空值求和，缺失不计为 0'
      },
      {
        label: '输出 Token',
        value: formatUsageTokens(s?.outputTokens),
        tip: '已返回输出 Token 的请求求和',
        description: '按请求的输出 Token 非空值求和，缺失不计为 0'
      },
      {
        label: '总 Token',
        value: formatUsageTokens(s?.totalTokens),
        tip: `完整样本 ${formatUsageCount(s?.knownUsageCount)} 条`,
        description: '仅累加总 Token 非空（输入、输出都已知）的请求，完整样本即这些请求的条数'
      },
      {
        label: '缓存命中率',
        value: formatUsageRate(s?.cacheHitRate),
        tip: formatUsageCacheCoverage(s) || '暂无覆盖样本',
        description:
          '缓存读 Token ÷ 完整输入 Token，分子分母取同一覆盖样本；显式 0 计入，缺失不计'
      }
    ]
  }
)

/** 加载汇总 */
const loadData = async () => {
  loading.value = true
  error.value = false
  try {
    summary.value = await UsageApi.getUsageSummary({ ...props.queryParams })
  } catch {
    error.value = true
    summary.value = undefined
  } finally {
    loading.value = false
  }
}

defineExpose({ loadData }) // 提供加载方法，搜索时由页面调用
</script>
