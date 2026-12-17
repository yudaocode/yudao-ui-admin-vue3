<!-- 用量分析页 -->
<script setup lang="ts">
import type { AiUsageReqVO } from '@/api/ai1/usage'
import type { FormInstance } from 'element-plus'

import { formatDateTime, beginOfDay, defaultShortcuts, endOfDay } from '@/utils/date'
import { parseId } from '@/utils'
import { AgentSelect } from '@/views/ai1/agent/components'
import { ModelSelect } from '@/views/ai1/model/components'
import { AiModelTypeEnum } from '@/utils/constants'
import { UserSelectV2 } from '@/views/system/user/components'

import UsageDetailTable from './modules/detail-table.vue'
import UsageSummaryCard from './modules/summary-card.vue'
import UsageTrendChart from './modules/trend-chart.vue'

defineOptions({ name: 'AiUsage' })

const route = useRoute() // 路由：支持 ?agentId= 预填
const message = useMessage()

const queryFormRef = ref<FormInstance>()
const queryParams = reactive<AiUsageReqVO>({
  agentId: undefined,
  modelId: undefined,
  userId: undefined,
  beginTime: []
})
const searchParams = reactive<AiUsageReqVO>({}) // 最近一次搜索的条件：子组件的切换与分页都基于它，避免带上未提交的表单值

const summaryRef = ref<InstanceType<typeof UsageSummaryCard>>()
const trendRef = ref<InstanceType<typeof UsageTrendChart>>()
const detailRef = ref<InstanceType<typeof UsageDetailTable>>()

/** 默认时间范围：近 7 天（含今天），与日期快捷选项「最近七天」一致 */
function getDefaultTimes() {
  return [
    formatDateTime(beginOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24 * 6))),
    formatDateTime(endOfDay(new Date()))
  ]
}

/** 搜索用量：以当前表单作为搜索条件，刷新汇总、趋势与明细 */
function handleQuery() {
  if (!queryParams.beginTime?.length) {
    message.warning('请选择时间范围')
    return
  }
  Object.assign(searchParams, { ...queryParams, beginTime: [...queryParams.beginTime] })
  summaryRef.value?.loadData()
  trendRef.value?.loadData()
  detailRef.value?.loadData()
}

/** 重置搜索条件：清空筛选，时间范围回到近 7 天 */
function handleReset() {
  queryFormRef.value?.resetFields()
  queryParams.beginTime = getDefaultTimes()
  handleQuery()
}

/** 初始化：默认近 7 天；支持路由参数 agentId 预选 Agent */
onMounted(() => {
  queryParams.beginTime = getDefaultTimes()
  const agentId = parseId(route.query.agentId)
  if (agentId) {
    queryParams.agentId = agentId
  }
  handleQuery()
})
</script>

<template>
  <DocAlert title="AI 用量分析" url="https://doc.iocoder.cn/ai/model-config/#_5-2-用量分析" />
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
          :shortcuts="defaultShortcuts"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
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
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 汇总 -->
  <UsageSummaryCard ref="summaryRef" :query-params="searchParams" />

  <!-- 趋势 -->
  <UsageTrendChart ref="trendRef" :query-params="searchParams" />

  <!-- 明细 -->
  <UsageDetailTable ref="detailRef" :query-params="searchParams" />
</template>
