<!-- 商城首页 -->
<script lang="ts" setup>
import type { DataComparisonRespVO } from '@/api/mall/statistics/common'
import type { MemberCountRespVO } from '@/api/mall/statistics/member'
import type { TradeOrderSummaryRespVO } from '@/api/mall/statistics/trade'

import { getUserCountComparison } from '@/api/mall/statistics/member'
import { getOrderComparison } from '@/api/mall/statistics/trade'
import { fenToYuan } from '@/utils'
import { MemberFunnelCard, MemberTerminalCard } from '@/views/mall/statistics/member/components'

import ComparisonCard from './modules/comparison-card.vue'
import MemberStatisticsCard from './modules/member-statistics-card.vue'
import OperationDataCard from './modules/operation-data-card.vue'
import ShortcutCard from './modules/shortcut-card.vue'
import TradeTrendCard from './modules/trade-trend-card.vue'

defineOptions({ name: 'MallHome' })

const loading = ref(true)
const orderComparison = ref<DataComparisonRespVO<TradeOrderSummaryRespVO>>()
const userComparison = ref<DataComparisonRespVO<MemberCountRespVO>>()

/** 加载交易对照数据 */
async function loadOrderComparison() {
  orderComparison.value = await getOrderComparison()
}

/** 加载会员用户数量对照数据 */
async function loadUserCountComparison() {
  userComparison.value = await getUserCountComparison()
}

/** 初始化 */
onMounted(async () => {
  loading.value = true
  try {
    await Promise.all([loadOrderComparison(), loadUserCountComparison()])
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <DocAlert title="商城手册（功能开启）" url="https://doc.iocoder.cn/mall/build/" />

  <div class="flex flex-col">
    <!-- 数据对照 -->
    <el-row :gutter="16" class="row">
      <el-col :md="6" :sm="12" :xs="24" :loading="loading">
        <ComparisonCard
          tag="今日"
          title="销售额"
          prefix="￥"
          :decimals="2"
          :value="fenToYuan(orderComparison?.value?.orderPayPrice || 0)"
          :reference="fenToYuan(orderComparison?.reference?.orderPayPrice || 0)"
        />
      </el-col>
      <el-col :md="6" :sm="12" :xs="24" :loading="loading">
        <ComparisonCard
          tag="今日"
          title="用户访问量"
          :value="Number(userComparison?.value?.visitUserCount || 0)"
          :reference="Number(userComparison?.reference?.visitUserCount || 0)"
        />
      </el-col>
      <el-col :md="6" :sm="12" :xs="24" :loading="loading">
        <ComparisonCard
          tag="今日"
          title="订单量"
          :value="orderComparison?.value?.orderPayCount || 0"
          :reference="orderComparison?.reference?.orderPayCount || 0"
        />
      </el-col>
      <el-col :md="6" :sm="12" :xs="24" :loading="loading">
        <ComparisonCard
          tag="今日"
          title="新增用户"
          :value="userComparison?.value?.registerUserCount || 0"
          :reference="userComparison?.reference?.registerUserCount || 0"
        />
      </el-col>
    </el-row>
    <el-row :gutter="16" class="row">
      <el-col :md="12">
        <!-- 快捷入口 -->
        <ShortcutCard />
      </el-col>
      <el-col :md="12">
        <!-- 运营数据 -->
        <OperationDataCard />
      </el-col>
    </el-row>
    <el-row :gutter="16" class="mb-4">
      <el-col :md="18" :sm="24">
        <!-- 会员概览 -->
        <MemberFunnelCard />
      </el-col>
      <el-col :md="6" :sm="24">
        <!-- 会员终端 -->
        <MemberTerminalCard />
      </el-col>
    </el-row>
    <!-- 交易量趋势 -->
    <TradeTrendCard class="mb-4" />
    <!-- 会员统计 -->
    <MemberStatisticsCard />
  </div>
</template>

<style lang="scss" scoped>
.row {
  .el-col {
    margin-bottom: 1rem;
  }
}
</style>
