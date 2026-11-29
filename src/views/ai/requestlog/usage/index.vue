<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="时间范围" prop="beginTime">
        <el-date-picker
          v-model="queryParams.beginTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :shortcuts="rangeShortcuts"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          :disabled-date="disabledRangeDate"
          @calendar-change="handleCalendarChange"
          @visible-change="handleVisibleChange"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="Agent" prop="agentId">
        <AgentSelect v-model="queryParams.agentId" clearable class="!w-240px" />
      </el-form-item>
      <el-form-item label="模型" prop="modelId">
        <ModelSelect
          v-model="queryParams.modelId"
          :type="AiModelTypeEnum.CHAT"
          clearable
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="用户" prop="userId">
        <UserSelectV2 v-model="queryParams.userId" class="!w-240px" />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 汇总：12 张卡在同一 el-row 流式排列，大屏 4 列、中屏 3 列、小屏 2 列都能整行排满 -->
  <el-alert
    v-if="summaryError"
    type="warning"
    :closable="false"
    show-icon
    class="mb-12px"
    title="汇总暂不可用，请稍后重试"
  />
  <el-row v-loading="summaryLoading" :gutter="16" class="mb-8px">
    <el-col v-for="card in summaryCards" :key="card.label" :xs="12" :sm="8" :lg="6">
      <el-card shadow="never" class="mb-8px">
        <div class="flex items-center text-13px text-[var(--el-text-color-secondary)]">
          {{ card.label }}
          <el-tooltip :content="card.desc" placement="top">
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

  <!-- 趋势 -->
  <ContentWrap title="趋势">
    <!-- 按日 / 按小时：放在标题行右侧；所选范围超过 2 天时按小时禁用 -->
    <template #header>
      <el-radio-group v-model="granularity" class="ml-auto" @change="getTrendList">
        <el-radio-button :value="AiUsageGranularityEnum.DAY">按日</el-radio-button>
        <el-radio-button :value="AiUsageGranularityEnum.HOUR" :disabled="!hourEnabled">
          按小时
        </el-radio-button>
      </el-radio-group>
    </template>
    <el-tabs v-model="trendTab" class="mb-8px">
      <el-tab-pane label="用户与会话" name="user" />
      <el-tab-pane label="Token" name="token" />
      <el-tab-pane label="请求" name="request" />
    </el-tabs>
    <div v-loading="trendLoading">
      <el-empty v-if="trendError" description="趋势暂不可用，请稍后重试" :image-size="80" />
      <el-empty
        v-else-if="trendEmpty"
        description="范围内暂无记录，请调整筛选条件"
        :image-size="80"
      />
      <Echart v-else :options="trendOptions" :height="320" />
    </div>
  </ContentWrap>

  <!-- 明细：时间范围与筛选同上，不提供导出 -->
  <ContentWrap>
    <el-tabs v-model="dimension" @tab-change="handleDimensionChange">
      <el-tab-pane label="按用户" :name="AiUsageDimensionEnum.USER" />
      <el-tab-pane label="按 Agent" :name="AiUsageDimensionEnum.AGENT" />
      <el-tab-pane label="按模型" :name="AiUsageDimensionEnum.MODEL" />
      <el-tab-pane label="按日期" :name="AiUsageDimensionEnum.DATE" />
    </el-tabs>
    <el-table v-loading="detailLoading" :data="detailList" :stripe="true">
      <template #empty>
        <el-empty
          :description="detailError ? '明细暂不可用，请稍后重试' : '范围内暂无记录，请调整筛选条件'"
          :image-size="80"
        />
      </template>
      <el-table-column v-if="dimension === AiUsageDimensionEnum.USER" label="用户" min-width="160">
        <template #default="scope">
          {{ scope.row.userNickname || `用户#${scope.row.userId}` }}
        </template>
      </el-table-column>
      <el-table-column
        v-else-if="dimension === AiUsageDimensionEnum.AGENT"
        label="Agent"
        min-width="160"
      >
        <template #default="scope">
          {{ scope.row.agentName || `Agent#${scope.row.agentId}` }}
        </template>
      </el-table-column>
      <el-table-column
        v-else-if="dimension === AiUsageDimensionEnum.MODEL"
        label="模型"
        min-width="160"
      >
        <template #default="scope">
          {{ scope.row.modelName || `模型#${scope.row.modelId}` }}
        </template>
      </el-table-column>
      <el-table-column v-else label="日期" prop="date" min-width="140" />
      <el-table-column label="会话" align="center" width="80">
        <template #default="scope">{{ formatCount(scope.row.sessionCount) }}</template>
      </el-table-column>
      <el-table-column label="消息" align="center" width="80">
        <template #default="scope">{{ formatCount(scope.row.messageCount) }}</template>
      </el-table-column>
      <el-table-column label="请求" align="center" width="80">
        <template #default="scope">{{ formatCount(scope.row.requestCount) }}</template>
      </el-table-column>
      <el-table-column label="失败" align="center" width="80">
        <template #default="scope">{{ formatCount(scope.row.failCount) }}</template>
      </el-table-column>
      <el-table-column label="输入 Token" align="center" width="100">
        <template #default="scope">{{ formatTokens(scope.row.inputTokens) }}</template>
      </el-table-column>
      <el-table-column label="输出 Token" align="center" width="100">
        <template #default="scope">{{ formatTokens(scope.row.outputTokens) }}</template>
      </el-table-column>
      <el-table-column label="总 Token" align="center" width="100">
        <template #default="scope">{{ formatTokens(scope.row.totalTokens) }}</template>
      </el-table-column>
      <!-- 缓存命中率：口径同指标卡，覆盖样本为空时显示「—」而不是 0% -->
      <el-table-column label="缓存命中率" align="center" width="120">
        <template #default="scope">
          <el-tooltip
            :content="formatCacheCoverage(scope.row)"
            placement="top"
            :disabled="!formatCacheCoverage(scope.row)"
          >
            <span>{{ formatRate(scope.row.cacheHitRate) }}</span>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="成功平均响应" align="center" width="120">
        <template #default="scope">{{ formatDuration(scope.row.avgDuration) }}</template>
      </el-table-column>
      <el-table-column
        label="最近使用"
        align="center"
        prop="lastUsedTime"
        :formatter="dateFormatter"
        width="180"
      />
    </el-table>
    <Pagination
      v-model:limit="detailParams.pageSize"
      v-model:page="detailParams.pageNo"
      :total="detailTotal"
      @pagination="getDetailList"
    />
  </ContentWrap>
</template>

<script setup lang="ts">
import type { EChartsOption } from 'echarts'
import dayjs from 'dayjs'
import { dateFormatter } from '@/utils/formatTime'
import { UsageApi, UsageDetail, UsageQuery, UsageSummary, UsageTrend } from '@/api/ai/usage'
import {
  AiModelTypeEnum,
  AiUsageDimensionEnum,
  AiUsageGranularityEnum
} from '@/views/ai/utils/constants'
import AgentSelect from '@/views/ai/agent/components/AgentSelect.vue'
import ModelSelect from '@/views/ai/model/components/ModelSelect.vue'
import UserSelectV2 from '@/views/system/user/components/UserSelectV2.vue'

/** AI 用量分析 */
defineOptions({ name: 'AiUsage' })

const route = useRoute() // 路由：支持 ?agentId= 预填
const message = useMessage() // 消息弹窗

const queryFormRef = ref() // 搜索的表单
const queryParams = reactive<UsageQuery>({
  agentId: undefined,
  modelId: undefined,
  userId: undefined,
  beginTime: []
})
const searchParams = ref<UsageQuery>({}) // 最近一次有效搜索的条件：趋势、明细的切换与分页都基于它，避免带上未提交的表单值

// ==================== 时间范围 ====================

// TODO @AI：看看别的统计，都是怎么样的。
const DEFAULT_RANGE_DAYS = 7 // 默认、重置时的时间范围：近 7 天
const MAX_RANGE_DAYS = 366 // 时间范围最长天数，与后端按日统计上限一致
const HOUR_MAX_RANGE_DAYS = 2 // 按小时统计允许的最长天数

/** 近 N 天的时间范围（含今天），精确到当天的 00:00:00 ~ 23:59:59 */
// TODO @AI：看看别的统计，都是怎么样的。
const buildRange = (days: number): [Date, Date] => {
  const end = dayjs()
  return [
    end
      .subtract(days - 1, 'day')
      .startOf('day')
      .toDate(),
    end.endOf('day').toDate()
  ]
}
// TODO @AI：看看别的统计，都是怎么样的。
const formatRange = (days: number) =>
  buildRange(days).map((date) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'))

// TODO @AI：看看别的统计，都是怎么样的。
const rangeShortcuts = [1, 7, 30].map((days) => ({
  text: `近 ${days} 天`,
  value: () => buildRange(days)
})) // 快捷选项：与手动选择写入同一个时间范围

/** 时间范围的自然日天数（含首尾两天）；未设置返回 0 */
// TODO @AI：看看别的统计，都是怎么样的。
const getRangeDays = (beginTime?: string[]) => {
  const [begin, end] = beginTime || []
  if (!begin || !end) {
    return 0
  }
  return dayjs(end).startOf('day').diff(dayjs(begin).startOf('day'), 'day') + 1
}

const pickedStart = ref<Date>() // 日期选择器中已选、尚未选结束的起始日期
const handleCalendarChange = (dates: [Date, Date | null]) => {
  pickedStart.value = dates[1] ? undefined : dates[0]
}
const handleVisibleChange = (visible: boolean) => {
  if (!visible) {
    pickedStart.value = undefined
  }
}
/** 选择起始日期后，禁用超出最长天数的日期 */
// TODO @AI：不用限制；后端的限制也去掉；使用全局的就行了。。。
const disabledRangeDate = (date: Date) => {
  if (!pickedStart.value) {
    return false
  }
  return Math.abs(dayjs(date).diff(pickedStart.value, 'day')) >= MAX_RANGE_DAYS
}

// TODO @AI：不用；默认，都可以使用；
const hourEnabled = computed(() => {
  const days = getRangeDays(searchParams.value.beginTime)
  return days > 0 && days <= HOUR_MAX_RANGE_DAYS
}) // 按小时：仅已搜索范围不超过 2 天时可用

// ==================== 格式化 ====================

/** 格式化数量：缺失时显示 -，不把未知当 0 */
// TODO @AI：看看要不要抽到 utils？
const formatCount = (value?: number | null) =>
  value === undefined || value === null ? '-' : String(value)

/** 格式化 Token：未知时显示 -，较大时缩写 */
// TODO @AI：看看要不要抽到 utils？
const formatTokens = (value?: number | null) => {
  if (value === undefined || value === null) {
    return '-'
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toFixed(1)}K`
  }
  return String(value)
}
const formatDuration = (value?: number | null) =>
  value === undefined || value === null ? '-' : `${(value / 1000).toFixed(2)}s`

/**
 * 格式化百分比（0~100）：最多 1 位小数，如 37.5%、40%；缺失或非有限值显示「—」，显式 0 显示 0%；
 * 非零但不足 0.1% 显示 <0.1%，接近但不足 100% 显示 >99.9%，避免四舍五入成 0% / 100%
 */
// TODO @AI：看看要不要抽到 utils？
const formatRate = (value?: number | null) => {
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return '—'
  }
  if (value > 0 && value < 0.1) {
    return '<0.1%'
  }
  if (value > 99.9 && value < 100) {
    return '>99.9%'
  }
  return `${Number(value.toFixed(1))}%`
}

/** 缓存覆盖说明：覆盖样本 / 可统计请求，缺失的请求不进分母 */
const formatCacheCoverage = (row?: {
  cacheCoveredRequestCount?: number
  cacheEligibleRequestCount?: number
}) => {
  const covered = row?.cacheCoveredRequestCount
  const eligible = row?.cacheEligibleRequestCount
  if (covered === undefined || covered === null || eligible === undefined || eligible === null) {
    return ''
  }
  if (!covered) {
    return `无覆盖样本（可统计 ${eligible} 条）`
  }
  const missing = eligible - covered
  return `覆盖样本 ${covered} / ${eligible} 条${missing > 0 ? `，缺失 ${missing} 条不进分母` : ''}`
}

// ==================== 汇总 ====================

const summaryLoading = ref(false)
const summaryError = ref(false)
const summary = ref<UsageSummary>()
const summaryCards = computed<{ label: string; value: string; tip: string; desc: string }[]>(() => {
  const s = summary.value
  return [
    // 使用规模
    {
      label: '活跃 Agent',
      value: formatCount(s?.activeAgentCount),
      tip: '产生对话请求的 Agent',
      desc: '筛选内产生对话请求且 Agent 非空，按 Agent 去重'
    },
    {
      label: '活跃用户',
      value: formatCount(s?.activeUserCount),
      tip: '产生模型请求的用户',
      desc: '按请求用户编号去重'
    },
    {
      label: '会话数',
      value: formatCount(s?.sessionCount),
      tip: '产生模型请求的会话',
      desc: '按请求会话编号去重（非空）'
    },
    {
      label: '消息数',
      value: formatCount(s?.messageCount),
      tip: '用户 + 助手消息',
      desc: '用户与助手消息合计，与模型请求数不等价'
    },
    // 请求
    {
      label: '请求数',
      value: formatCount(s?.requestCount),
      tip: `成功 ${formatCount(s?.successCount)} · 失败 ${formatCount(s?.failCount)} · 取消 ${formatCount(s?.cancelCount)}`,
      desc: '成功、失败、取消合计'
    },
    {
      label: '成功率',
      value: s?.requestCount ? formatRate((s.successCount / s.requestCount) * 100) : '-',
      tip: `成功 ${formatCount(s?.successCount)} ÷ 请求 ${formatCount(s?.requestCount)}`,
      desc: '成功 ÷ 请求数（含失败、取消）'
    },
    {
      label: '成功平均响应',
      value: formatDuration(s?.avgDuration),
      tip: '仅统计成功请求耗时',
      desc: '只取成功请求的平均耗时'
    },
    {
      label: '用量未知',
      value: s ? `${formatCount(s.unknownUsageCount)} 条` : '-',
      tip: '输入或输出 Token 缺失',
      desc: '输入或输出 Token 缺失的请求，无完整总量；未知不等于 0'
    },
    // Token
    {
      label: '输入 Token',
      value: formatTokens(s?.inputTokens),
      tip: '已返回输入 Token 的请求求和',
      desc: '按请求的输入 Token 非空值求和，缺失不计为 0'
    },
    {
      label: '输出 Token',
      value: formatTokens(s?.outputTokens),
      tip: '已返回输出 Token 的请求求和',
      desc: '按请求的输出 Token 非空值求和，缺失不计为 0' // TODO @AI：description
    },
    {
      label: '总 Token',
      value: formatTokens(s?.totalTokens),
      tip: `完整样本 ${formatCount(s?.knownUsageCount)} 条`,
      desc: '仅累加总 Token 非空（输入、输出都已知）的请求，完整样本即这些请求的条数'
    },
    {
      label: '缓存命中率',
      value: formatRate(s?.cacheHitRate),
      tip: formatCacheCoverage(s) || '暂无覆盖样本',
      desc: '缓存读 Token ÷ 完整输入 Token，分子分母取同一覆盖样本；显式 0 计入，缺失不计'
    }
  ]
})

let summaryRequestId = 0 // 汇总请求序号：只采纳最新一次请求的结果
const getSummary = async () => {
  const requestId = ++summaryRequestId // TODO @AI：不要做 seq 这种逻辑；看看还有没其它管理界面也出现了；过度了；
  summaryLoading.value = true
  summaryError.value = false
  try {
    const data = await UsageApi.getUsageSummary(searchParams.value)
    if (requestId !== summaryRequestId) {
      return
    }
    summary.value = data
  } catch {
    if (requestId !== summaryRequestId) {
      return
    }
    summaryError.value = true
    summary.value = undefined
  } finally {
    if (requestId === summaryRequestId) {
      summaryLoading.value = false
    }
  }
}

// ==================== 趋势 ====================

const trendTab = ref<'user' | 'token' | 'request'>('user')
const granularity = ref<string>(AiUsageGranularityEnum.DAY)
const trendLoading = ref(false)
const trendError = ref(false)
const trendList = ref<UsageTrend[]>([])
const trendEmpty = computed(
  () =>
    trendList.value.length === 0 ||
    trendList.value.every((item) => !item.messageCount && !item.requestCount && !item.sessionCount)
)
const trendOptions = computed<EChartsOption>(() => {
  const list = trendList.value
  // 缺失的值保留为 null：折线断开、柱子留空，不把未知画成 0
  const pick = (key: keyof UsageTrend) =>
    list.map((item) => (item[key] as number | null | undefined) ?? null)
  const line = (name: string, key: keyof UsageTrend, extra: object = {}) => ({
    name,
    type: 'line' as const,
    smooth: true,
    data: pick(key),
    ...extra
  })
  const tokenBar = (name: string, key: keyof UsageTrend) => ({
    name,
    type: 'bar' as const,
    stack: 'token',
    data: pick(key),
    tooltip: { valueFormatter: (value) => formatTokens(value as number | null) }
  })
  let series: any[]
  let yAxis: EChartsOption['yAxis']
  if (trendTab.value === 'user') {
    series = [
      line('活跃用户', 'activeUserCount'),
      line('会话数', 'sessionCount'),
      line('消息数', 'messageCount')
    ]
    yAxis = [{ type: 'value', name: '数量', minInterval: 1 }]
  } else if (trendTab.value === 'token') {
    series = [
      tokenBar('输入 Token', 'inputTokens'),
      tokenBar('输出 Token', 'outputTokens'),
      line('缓存命中率', 'cacheHitRate', {
        yAxisIndex: 1,
        connectNulls: false,
        tooltip: { valueFormatter: (value) => formatRate(value as number | null) }
      })
    ]
    // 右轴固定 0~100%：图例隐藏命中率或某段全为空时，刻度也不会漂移
    yAxis = [
      { type: 'value', name: 'Token', axisLabel: { formatter: (value) => formatTokens(value) } },
      {
        type: 'value',
        name: '命中率',
        min: 0,
        max: 100,
        axisLabel: { formatter: '{value}%' },
        splitLine: { show: false }
      }
    ]
  } else {
    series = [line('请求数', 'requestCount'), line('失败数', 'failCount')]
    yAxis = [{ type: 'value', name: '请求', minInterval: 1 }]
  }
  return {
    tooltip: { trigger: 'axis' },
    legend: { data: series.map((item) => item.name), bottom: 0 },
    grid: { left: 60, right: 60, bottom: 60, top: 40 },
    xAxis: { type: 'category', data: list.map((item) => item.time) },
    yAxis,
    series
  } as EChartsOption
})

let trendRequestId = 0 // 趋势请求序号：快速切换筛选或粒度时，丢弃过期的响应
const getTrendList = async () => {
  if (!hourEnabled.value) {
    granularity.value = AiUsageGranularityEnum.DAY
  }
  const requestId = ++trendRequestId
  trendLoading.value = true
  trendError.value = false
  try {
    const data = await UsageApi.getUsageTrendList({
      ...searchParams.value,
      granularity: granularity.value
    })
    if (requestId !== trendRequestId) {
      return
    }
    trendList.value = data
  } catch {
    if (requestId !== trendRequestId) {
      return
    }
    trendError.value = true
    trendList.value = []
  } finally {
    if (requestId === trendRequestId) {
      trendLoading.value = false
    }
  }
}

// ==================== 明细 ====================

const dimension = ref<string>(AiUsageDimensionEnum.USER)
const detailLoading = ref(false)
const detailError = ref(false)
const detailList = ref<UsageDetail[]>([])
const detailTotal = ref(0)
const detailParams = reactive({ pageNo: 1, pageSize: 10 })

let detailRequestId = 0 // 明细请求序号：快速切换筛选、维度或分页时，丢弃过期的响应
const getDetailList = async () => {
  const requestId = ++detailRequestId
  detailLoading.value = true
  detailError.value = false
  try {
    const data = await UsageApi.getUsagePage({
      ...searchParams.value,
      dimension: dimension.value,
      ...detailParams
    })
    if (requestId !== detailRequestId) {
      return
    }
    detailList.value = data.list
    detailTotal.value = data.total
  } catch {
    if (requestId !== detailRequestId) {
      return
    }
    detailError.value = true
    detailList.value = []
    detailTotal.value = 0
  } finally {
    if (requestId === detailRequestId) {
      detailLoading.value = false
    }
  }
}

const handleDimensionChange = () => {
  // 先清空旧维度的数据，避免旧行套用新维度的列（如显示 Agent#undefined）
  detailList.value = []
  detailTotal.value = 0
  detailParams.pageNo = 1
  getDetailList()
}

// ==================== 搜索 ====================

/** 搜索按钮操作：校验时间范围后，以当前表单作为有效条件刷新汇总、趋势与明细 */
const handleQuery = () => {
  const days = getRangeDays(queryParams.beginTime)
  if (!days) {
    message.warning('请选择时间范围')
    return
  }
  if (days > MAX_RANGE_DAYS) {
    message.warning(`时间范围不能超过 ${MAX_RANGE_DAYS} 天`)
    return
  }
  searchParams.value = { ...queryParams, beginTime: [...(queryParams.beginTime || [])] }
  detailParams.pageNo = 1
  getSummary()
  getTrendList()
  getDetailList()
}

/** 重置按钮操作：清空筛选，时间范围回到近 7 天 */
const resetQuery = () => {
  queryFormRef.value?.resetFields()
  queryParams.beginTime = formatRange(DEFAULT_RANGE_DAYS)
  handleQuery()
}

/** 初始化：默认近 7 天；支持路由参数 agentId 预选 Agent */
onMounted(() => {
  queryParams.beginTime = formatRange(DEFAULT_RANGE_DAYS)
  const agentId = Number(route.query.agentId)
  if (agentId) {
    queryParams.agentId = agentId
  }
  handleQuery()
})

// TODO @AI：这个文件，要不要拆小；好维护；类似首页；
</script>
