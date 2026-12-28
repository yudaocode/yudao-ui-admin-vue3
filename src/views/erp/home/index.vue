<!-- ERP 首页 -->
<script lang="ts" setup>
import type {
  ErpPurchaseSummaryRespVO,
  ErpPurchaseTimeSummaryRespVO
} from '@/api/erp/statistics/purchase'
import type { ErpSaleSummaryRespVO, ErpSaleTimeSummaryRespVO } from '@/api/erp/statistics/sale'

import { getPurchaseSummary, getPurchaseTimeSummary } from '@/api/erp/statistics/purchase'
import { getSaleSummary, getSaleTimeSummary } from '@/api/erp/statistics/sale'

import SummaryCard from './modules/summary-card.vue'
import TimeSummaryChart from './modules/time-summary-chart.vue'

defineOptions({ name: 'ErpHome' })

const loading = ref(true)
const saleSummary = ref<ErpSaleSummaryRespVO>()
const saleTimeSummaryList = ref<ErpSaleTimeSummaryRespVO[]>()
const purchaseSummary = ref<ErpPurchaseSummaryRespVO>()
const purchaseTimeSummaryList = ref<ErpPurchaseTimeSummaryRespVO[]>()

/** 加载销售统计 */
async function loadSaleSummary() {
  saleSummary.value = await getSaleSummary()
  saleTimeSummaryList.value = await getSaleTimeSummary()
}

/** 加载采购统计 */
async function loadPurchaseSummary() {
  purchaseSummary.value = await getPurchaseSummary()
  purchaseTimeSummaryList.value = await getPurchaseTimeSummary()
}

/** 初始化 */
onMounted(async () => {
  loading.value = true
  try {
    await Promise.all([loadSaleSummary(), loadPurchaseSummary()])
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <DocAlert title="ERP 手册（功能开启）" url="https://doc.iocoder.cn/erp/build/" />

  <div class="flex flex-col">
    <!-- 销售/采购的全局统计 -->
    <ElRow :gutter="16" class="row">
      <ElCol :md="6" :sm="12" :xs="24" :loading="loading">
        <SummaryCard title="今日销售" :value="saleSummary?.todayPrice" />
      </ElCol>
      <ElCol :md="6" :sm="12" :xs="24" :loading="loading">
        <SummaryCard title="昨日销售" :value="saleSummary?.yesterdayPrice" />
      </ElCol>
      <ElCol :md="6" :sm="12" :xs="24" :loading="loading">
        <SummaryCard title="今日采购" :value="purchaseSummary?.todayPrice" />
      </ElCol>
      <ElCol :md="6" :sm="12" :xs="24" :loading="loading">
        <SummaryCard title="昨日采购" :value="purchaseSummary?.yesterdayPrice" />
      </ElCol>
      <ElCol :md="6" :sm="12" :xs="24" :loading="loading">
        <SummaryCard title="本月销售" :value="saleSummary?.monthPrice" />
      </ElCol>
      <ElCol :md="6" :sm="12" :xs="24" :loading="loading">
        <SummaryCard title="今年销售" :value="saleSummary?.yearPrice" />
      </ElCol>
      <ElCol :md="6" :sm="12" :xs="24" :loading="loading">
        <SummaryCard title="本月采购" :value="purchaseSummary?.monthPrice" />
      </ElCol>
      <ElCol :md="6" :sm="12" :xs="24" :loading="loading">
        <SummaryCard title="今年采购" :value="purchaseSummary?.yearPrice" />
      </ElCol>
    </ElRow>
    <!-- 销售/采购的时段统计 -->
    <ElRow :gutter="16" class="row">
      <!-- 销售统计 -->
      <ElCol :md="12" :sm="12" :xs="24" :loading="loading">
        <TimeSummaryChart title="销售统计" :value="saleTimeSummaryList" />
      </ElCol>
      <!-- 采购统计 -->
      <ElCol :md="12" :sm="12" :xs="24" :loading="loading">
        <TimeSummaryChart title="采购统计" :value="purchaseTimeSummaryList" />
      </ElCol>
    </ElRow>
  </div>
</template>

<style lang="scss" scoped>
.row {
  .el-col {
    margin-bottom: 1rem;
  }
}
</style>
