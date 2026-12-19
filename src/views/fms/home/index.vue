<!-- FMS 首页 -->
<script lang="ts" setup>
import type { FmsHomeMetricDetailRespVO, FmsHomeMetricRespVO, FmsHomeRespVO } from '@/api/fms/home'

import { getHome, getHomeMetricDetail } from '@/api/fms/home'
import { useFmsStore } from '@/views/fms/store/fms'

import FmsHomeMetricCards from './modules/metric-cards.vue'
import FmsHomeMetricCharts from './modules/metric-charts.vue'
import FmsHomeShortcuts from './modules/shortcuts.vue'

defineOptions({ name: 'FmsHome' })

const fmsStore = useFmsStore()

const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false) // 首页加载状态
const metricLoading = ref(false)
const home = ref<FmsHomeRespVO>() // 首页数据
const metricDetail = ref<FmsHomeMetricDetailRespVO>()
const selectedMetricKey = ref<string>()

watch(accountSetId, init, { immediate: true })

/** 初始化首页 */
async function init() {
  home.value = undefined
  metricLoading.value = false
  selectedMetricKey.value = undefined
  metricDetail.value = undefined
  const currentAccountSetId = accountSetId.value
  if (!currentAccountSetId) {
    loading.value = false
    return
  }
  await loadHome(currentAccountSetId)
}

/** 加载首页数据 */
async function loadHome(currentAccountSetId: number) {
  loading.value = true
  try {
    const result = await getHome(currentAccountSetId)
    if (accountSetId.value === currentAccountSetId) {
      home.value = result
      const firstMetric = result.metrics[0]
      if (firstMetric) {
        await selectMetric(firstMetric)
      }
    }
  } finally {
    if (accountSetId.value === currentAccountSetId) {
      loading.value = false
    }
  }
}

/** 选择财务指标 */
async function selectMetric(metric: FmsHomeMetricRespVO) {
  const currentAccountSetId = accountSetId.value
  if (!currentAccountSetId) {
    return
  }
  selectedMetricKey.value = metric.key
  metricDetail.value = undefined
  metricLoading.value = true
  // 连点指标卡或切换账套后，旧指标的响应不再写入
  const isCurrent = () =>
    accountSetId.value === currentAccountSetId && selectedMetricKey.value === metric.key
  try {
    const result = await getHomeMetricDetail(currentAccountSetId, metric.key)
    if (isCurrent()) {
      metricDetail.value = result
    }
  } finally {
    if (isCurrent()) {
      metricLoading.value = false
    }
  }
}
</script>

<template>
  <doc-alert title="FMS 手册（功能开启）" url="https://doc.iocoder.cn/fms/build/" />

  <div class="flex flex-col gap-16px">
    <FmsHomeShortcuts />
    <ContentWrap v-loading="loading">
      <FmsHomeMetricCards
        :home="home"
        :selected-metric-key="selectedMetricKey"
        @select="selectMetric"
      />
      <FmsHomeMetricCharts
        class="mt-28px"
        :home="home"
        :metric-detail="metricDetail"
        :selected-metric-key="selectedMetricKey"
        :loading="metricLoading"
      />
    </ContentWrap>
  </div>
</template>
