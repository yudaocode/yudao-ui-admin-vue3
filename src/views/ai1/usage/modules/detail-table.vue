<template>
  <!-- 明细：时间范围与筛选同上，不提供导出 -->
  <ContentWrap>
    <el-tabs v-model="dimension" @tab-change="handleDimensionChange">
      <el-tab-pane label="按用户" :name="AiUsageDimensionEnum.USER" />
      <el-tab-pane label="按 Agent" :name="AiUsageDimensionEnum.AGENT" />
      <el-tab-pane label="按模型" :name="AiUsageDimensionEnum.MODEL" />
      <el-tab-pane label="按日期" :name="AiUsageDimensionEnum.DATE" />
    </el-tabs>
    <el-table v-loading="loading" :data="list" :stripe="true">
      <template #empty>
        <el-empty
          :description="error ? '明细暂不可用，请稍后重试' : '范围内暂无记录，请调整筛选条件'"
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
        <template #default="scope">{{ formatUsageCount(scope.row.sessionCount) }}</template>
      </el-table-column>
      <el-table-column label="消息" align="center" width="80">
        <template #default="scope">{{ formatUsageCount(scope.row.messageCount) }}</template>
      </el-table-column>
      <el-table-column label="请求" align="center" width="80">
        <template #default="scope">{{ formatUsageCount(scope.row.requestCount) }}</template>
      </el-table-column>
      <el-table-column label="失败" align="center" width="80">
        <template #default="scope">{{ formatUsageCount(scope.row.failCount) }}</template>
      </el-table-column>
      <el-table-column label="输入 Token" align="center" width="100">
        <template #default="scope">{{ formatUsageTokens(scope.row.inputTokens) }}</template>
      </el-table-column>
      <el-table-column label="输出 Token" align="center" width="100">
        <template #default="scope">{{ formatUsageTokens(scope.row.outputTokens) }}</template>
      </el-table-column>
      <el-table-column label="总 Token" align="center" width="100">
        <template #default="scope">{{ formatUsageTokens(scope.row.totalTokens) }}</template>
      </el-table-column>
      <!-- 缓存命中率：口径同指标卡，覆盖样本为空时显示「—」而不是 0% -->
      <el-table-column label="缓存命中率" align="center" width="120">
        <template #default="scope">
          <el-tooltip
            :content="formatUsageCacheCoverage(scope.row)"
            placement="top"
            :disabled="!formatUsageCacheCoverage(scope.row)"
          >
            <span>{{ formatUsageRate(scope.row.cacheHitRate) }}</span>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="成功平均响应" align="center" width="120">
        <template #default="scope">{{ formatUsageDuration(scope.row.avgDuration) }}</template>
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
      v-model:limit="pageParams.pageSize"
      v-model:page="pageParams.pageNo"
      :total="total"
      @pagination="getList"
    />
  </ContentWrap>
</template>

<script setup lang="ts">
import { dateFormatter } from '@/utils/formatTime'
import type { AiUsageDetailRespVO, AiUsageReqVO } from '@/api/ai1/usage'
import { getUsagePage } from '@/api/ai1/usage'
import { AiUsageDimensionEnum } from '@/views/ai1/utils/constants'
import {
  formatUsageCacheCoverage,
  formatUsageCount,
  formatUsageDuration,
  formatUsageRate,
  formatUsageTokens
} from '@/views/ai1/utils/format'

/** AI 用量分析：明细 */
defineOptions({ name: 'AiUsageDetailTable' })

const props = defineProps<{
  queryParams: AiUsageReqVO // 搜索条件
}>()

const dimension = ref<string>(AiUsageDimensionEnum.USER) // 明细维度
const loading = ref(false) // 加载中
const error = ref(false) // 是否加载失败
const list = ref<AiUsageDetailRespVO[]>([]) // 明细列表
const total = ref(0) // 明细总数
const pageParams = reactive({ pageNo: 1, pageSize: 10 }) // 分页参数

/** 加载当前页明细 */
const getList = async () => {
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
const loadData = () => {
  pageParams.pageNo = 1
  getList()
}

/** 切换维度：先清空旧维度的数据，避免旧行套用新维度的列（如显示 Agent#undefined） */
const handleDimensionChange = () => {
  list.value = []
  total.value = 0
  loadData()
}

defineExpose({ loadData }) // 提供加载方法，搜索时由页面调用
</script>
