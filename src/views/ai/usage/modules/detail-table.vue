<!-- AI 用量分析：明细 -->
<script setup lang="ts">
import type { AiUsageDetailRespVO, AiUsageReqVO } from '@/api/ai/usage'

import { getUsagePage } from '@/api/ai/usage'
import { dateTimeColumnFormatter, formatMsDuration } from '@/utils/date'
import { AiUsageDimensionEnum } from '@/utils/constants'
import {
  formatUsageCacheCoverage,
  formatUsageCount,
  formatUsageRate,
  formatUsageTokens
} from '@/views/ai/utils'

defineOptions({ name: 'AiUsageDetailTable' })

const props = defineProps<{
  queryParams: AiUsageReqVO // 搜索条件
}>()

const dimension = ref<string>(AiUsageDimensionEnum.USER)
const loading = ref(false)
const error = ref(false)
const list = ref<AiUsageDetailRespVO[]>([])
const total = ref(0)
const pageParams = reactive({ pageNo: 1, pageSize: 10 })

/** 刷新当前页明细 */
async function handleRefresh() {
  loading.value = true
  error.value = false
  try {
    const data = await getUsagePage({
      ...props.queryParams,
      dimension: dimension.value,
      ...pageParams
    })
    list.value = data.list
    total.value = data.total
  } catch {
    error.value = true
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

/** 重新搜索：回到第 1 页 */
function loadData() {
  pageParams.pageNo = 1
  handleRefresh()
}

/** 切换维度：先清空旧维度的数据，避免旧行套用新维度的列（如显示 Agent#undefined） */
function handleDimensionChange() {
  list.value = []
  total.value = 0
  loadData()
}

defineExpose({ loadData })
</script>

<template>
  <!-- 明细：时间范围与筛选同上，不提供导出 -->
  <ContentWrap>
    <ElTabs v-model="dimension" @tab-change="handleDimensionChange">
      <ElTabPane label="按用户" :name="AiUsageDimensionEnum.USER" />
      <ElTabPane label="按 Agent" :name="AiUsageDimensionEnum.AGENT" />
      <ElTabPane label="按模型" :name="AiUsageDimensionEnum.MODEL" />
      <ElTabPane label="按日期" :name="AiUsageDimensionEnum.DATE" />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <template #empty>
        <ElEmpty
          :description="error ? '明细暂不可用，请稍后重试' : '范围内暂无记录，请调整筛选条件'"
          :image-size="80"
        />
      </template>
      <ElTableColumn v-if="dimension === AiUsageDimensionEnum.USER" label="用户" min-width="160">
        <template #default="scope">
          {{ scope.row.userNickname || `用户#${scope.row.userId}` }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-else-if="dimension === AiUsageDimensionEnum.AGENT"
        label="Agent"
        min-width="160"
      >
        <template #default="scope">
          {{ scope.row.agentName || `Agent#${scope.row.agentId}` }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-else-if="dimension === AiUsageDimensionEnum.MODEL"
        label="模型"
        min-width="160"
      >
        <template #default="scope">
          {{ scope.row.modelName || `模型#${scope.row.modelId}` }}
        </template>
      </ElTableColumn>
      <ElTableColumn v-else label="日期" prop="date" min-width="140" />
      <ElTableColumn label="会话" align="center" width="80">
        <template #default="scope">{{ formatUsageCount(scope.row.sessionCount) }}</template>
      </ElTableColumn>
      <ElTableColumn label="消息" align="center" width="80">
        <template #default="scope">{{ formatUsageCount(scope.row.messageCount) }}</template>
      </ElTableColumn>
      <ElTableColumn label="请求" align="center" width="80">
        <template #default="scope">{{ formatUsageCount(scope.row.requestCount) }}</template>
      </ElTableColumn>
      <ElTableColumn label="失败" align="center" width="80">
        <template #default="scope">{{ formatUsageCount(scope.row.failCount) }}</template>
      </ElTableColumn>
      <ElTableColumn label="输入 Token" align="center" width="100">
        <template #default="scope">{{ formatUsageTokens(scope.row.inputTokens) }}</template>
      </ElTableColumn>
      <ElTableColumn label="输出 Token" align="center" width="100">
        <template #default="scope">{{ formatUsageTokens(scope.row.outputTokens) }}</template>
      </ElTableColumn>
      <ElTableColumn label="总 Token" align="center" width="100">
        <template #default="scope">{{ formatUsageTokens(scope.row.totalTokens) }}</template>
      </ElTableColumn>
      <!-- 缓存命中率：口径同指标卡，覆盖样本为空时显示「—」而不是 0% -->
      <ElTableColumn label="缓存命中率" align="center" width="120">
        <template #default="scope">
          <ElTooltip
            :content="formatUsageCacheCoverage(scope.row)"
            placement="top"
            :disabled="!formatUsageCacheCoverage(scope.row)"
          >
            <span>{{ formatUsageRate(scope.row.cacheHitRate) }}</span>
          </ElTooltip>
        </template>
      </ElTableColumn>
      <ElTableColumn label="成功平均响应" align="center" width="120">
        <template #default="scope">{{ formatMsDuration(scope.row.avgDuration) }}</template>
      </ElTableColumn>
      <ElTableColumn
        label="最近使用"
        align="center"
        prop="lastUsedTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
    </ElTable>
    <Pagination
      v-model:limit="pageParams.pageSize"
      v-model:page="pageParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
