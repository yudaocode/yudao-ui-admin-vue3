<template>
  <doc-alert title="AI 用量分析" url="https://doc.iocoder.cn/ai/model-config/#_5-2-用量分析" />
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
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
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

<script setup lang="ts">
import { beginOfDay, defaultShortcuts, endOfDay, formatDate } from '@/utils/formatTime'
import { UsageQuery } from '@/api/ai1/usage'
import { AiModelTypeEnum } from '@/views/ai1/utils/constants'
import AgentSelect from '@/views/ai1/agent/components/AgentSelect.vue'
import ModelSelect from '@/views/ai1/model/components/ModelSelect.vue'
import UserSelectV2 from '@/views/system/user/components/UserSelectV2.vue'
import UsageSummaryCard from './components/UsageSummaryCard.vue'
import UsageTrendChart from './components/UsageTrendChart.vue'
import UsageDetailTable from './components/UsageDetailTable.vue'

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
const searchParams = reactive<UsageQuery>({}) // 最近一次搜索的条件：子组件的切换与分页都基于它，避免带上未提交的表单值

const summaryRef = ref<InstanceType<typeof UsageSummaryCard>>() // 汇总
const trendRef = ref<InstanceType<typeof UsageTrendChart>>() // 趋势
const detailRef = ref<InstanceType<typeof UsageDetailTable>>() // 明细

/** 默认时间范围：近 7 天（含今天），与日期快捷选项「最近七天」一致 */
const getDefaultTimes = () => [
  formatDate(beginOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24 * 6))),
  formatDate(endOfDay(new Date()))
]

// ==================== 搜索 ====================

/** 搜索按钮操作：以当前表单作为搜索条件，刷新汇总、趋势与明细 */
const handleQuery = () => {
  if (!queryParams.beginTime?.length) {
    message.warning('请选择时间范围')
    return
  }
  Object.assign(searchParams, { ...queryParams, beginTime: [...queryParams.beginTime] })
  summaryRef.value?.loadData()
  trendRef.value?.loadData()
  detailRef.value?.loadData()
}

/** 重置按钮操作：清空筛选，时间范围回到近 7 天 */
const resetQuery = () => {
  queryFormRef.value?.resetFields()
  queryParams.beginTime = getDefaultTimes()
  handleQuery()
}

/** 初始化：默认近 7 天；支持路由参数 agentId 预选 Agent */
onMounted(() => {
  queryParams.beginTime = getDefaultTimes()
  const agentId = Number(route.query.agentId)
  if (agentId) {
    queryParams.agentId = agentId
  }
  handleQuery()
})
</script>
