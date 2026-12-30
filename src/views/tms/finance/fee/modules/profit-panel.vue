<!-- 单票、单车、单客毛利分析 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  TmsProfitPageReqVO,
  TmsProfitRespVO,
  TmsProfitSummaryRespVO
} from '@/api/tms/finance/fee'

import { getProfitPage, getProfitSummary } from '@/api/tms/finance/fee'
import { DICT_TYPE } from '@/utils/constants'
import { DEFAULT_TIME_RANGE } from '@/utils/date'
import { formatFenToYuan, formatRatioAsPercent } from '@/utils/number'

defineOptions({ name: 'TmsProfitPanel' })

const DIMENSIONS = [
  { value: 'order', label: '单票毛利', noLabel: '订单号', nameLabel: '货主' },
  { value: 'trip', label: '单车毛利', noLabel: '派车单号', nameLabel: '车牌' },
  { value: 'customer', label: '单客毛利', noLabel: '货主', nameLabel: '' }
]

const loading = ref(true)
const list = ref<TmsProfitRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsProfitPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  dimension: 'order',
  keyword: undefined,
  createTime: undefined
})
const queryFormRef = ref<FormInstance>()
const summary = ref<TmsProfitSummaryRespVO>()
const dimension = computed(
  () => DIMENSIONS.find((item) => item.value === queryParams.dimension) || DIMENSIONS[0]
)
const summaryRate = computed(() => {
  if (!summary.value?.receivableAmount) {
    return ''
  }
  return `${formatRatioAsPercent(summary.value.profit, summary.value.receivableAmount)}%`
})

/** 刷新列表和汇总 */
async function handleRefresh() {
  loading.value = true
  try {
    const [data, summaryData] = await Promise.all([
      getProfitPage(queryParams),
      getProfitSummary(queryParams.createTime)
    ])
    list.value = data.list
    total.value = data.total
    summary.value = summaryData
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="90px"
    >
      <ElFormItem label="关键字" prop="keyword">
        <ElInput
          v-model="queryParams.keyword"
          class="!w-240px"
          clearable
          placeholder="请输入关键字"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="下单时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap v-if="summary">
    <ElRow :gutter="16">
      <ElCol :span="6">
        <ElStatistic :value="formatFenToYuan(summary.receivableAmount)" title="总应收(元)">
          <template #suffix>
            <span class="text-12px">{{ summary.orderCount }} 票</span>
          </template>
        </ElStatistic>
      </ElCol>
      <ElCol :span="6">
        <ElStatistic :value="formatFenToYuan(summary.payableAmount)" title="总应付，含分摊(元)" />
      </ElCol>
      <ElCol :span="6">
        <ElStatistic :value="formatFenToYuan(summary.profit)" title="综合毛利(元)">
          <template #suffix>
            <span class="text-12px">{{ summaryRate }}</span>
          </template>
        </ElStatistic>
      </ElCol>
      <ElCol :span="6">
        <ElStatistic
          :value="`${summary.costedOrderCount} / ${summary.orderCount}`"
          title="成本已归集票数"
        />
      </ElCol>
    </ElRow>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElRadioGroup v-model="queryParams.dimension" class="mb-12px" @change="handleQuery">
      <ElRadioButton v-for="item in DIMENSIONS" :key="item.value" :value="item.value">
        {{ item.label }}
      </ElRadioButton>
    </ElRadioGroup>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn :label="dimension.noLabel" min-width="180" prop="no" />
      <ElTableColumn
        v-if="dimension.nameLabel"
        :label="dimension.nameLabel"
        min-width="150"
        prop="name"
      />
      <ElTableColumn
        v-if="queryParams.dimension === 'order'"
        align="center"
        label="业务模式"
        width="100"
      >
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_TRANSPORT_MODE" :value="row.transportMode" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="应收(元)" prop="receivableAmount" width="130">
        <template #default="{ row }">
          {{ formatFenToYuan(row.receivableAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="直属应付(元)" prop="directCost" width="130">
        <template #default="{ row }">
          {{ formatFenToYuan(row.directCost) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="分摊成本(元)" prop="allocatedCost" width="130">
        <template #default="{ row }">
          {{ formatFenToYuan(row.allocatedCost) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="毛利(元)" width="130">
        <template #default="{ row }">
          <span
            :class="
              row.profit < 0 ? 'text-[var(--el-color-danger)]' : 'text-[var(--el-color-success)]'
            "
          >
            {{ formatFenToYuan(row.profit) }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="毛利率" width="100">
        <template #default="{ row }">
          {{ row.profitRate === undefined || row.profitRate === null ? '' : `${row.profitRate}%` }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-if="queryParams.dimension === 'order'"
        align="center"
        label="成本归集"
        width="100"
      >
        <template #default="{ row }">
          <ElTag :type="row.costed ? 'success' : 'info'">
            {{ row.costed ? '已归集' : '未归集' }}
          </ElTag>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
    <div class="text-12px text-gray-500">
      毛利 = 订单应收 − 订单直属应付 −
      车次分摊成本；对账单调差不计入毛利。多段运输的订单会出现在多个车次，单车毛利不能跨车次合计。
    </div>
  </ContentWrap>
</template>
