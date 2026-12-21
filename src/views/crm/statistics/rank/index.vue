<!-- 排行榜页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CrmStatisticsRankReqVO } from '@/api/crm/statistics/rank'

import { getSimpleDeptList } from '@/api/system/dept'
import { useUserStore } from '@/store/modules/user'
import { formatDateTime, beginOfDay, defaultShortcuts, endOfDay } from '@/utils/date'
import { defaultProps, handleTree } from '@/utils/tree'

import ContactCountRank from './modules/contact-count-rank.vue'
import ContractCountRank from './modules/contract-count-rank.vue'
import ContractPriceRank from './modules/contract-price-rank.vue'
import CustomerCountRank from './modules/customer-count-rank.vue'
import FollowCountRank from './modules/follow-count-rank.vue'
import FollowCustomerCountRank from './modules/follow-customer-count-rank.vue'
import ProductSalesRank from './modules/product-sales-rank.vue'
import ReceivablePriceRank from './modules/receivable-price-rank.vue'

defineOptions({ name: 'CrmStatisticsRank' })

const queryParams = reactive<CrmStatisticsRankReqVO>({
  deptId: useUserStore().getUser.deptId,
  times: [
    // 默认显示最近一周的数据
    formatDateTime(beginOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24 * 7))),
    formatDateTime(endOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24)))
  ]
})
const queryFormRef = ref<FormInstance>()
const deptList = ref<Tree[]>([])

const activeTab = ref('contractPriceRank')
const contractPriceRankRef = ref<InstanceType<typeof ContractPriceRank>>()
const receivablePriceRankRef = ref<InstanceType<typeof ReceivablePriceRank>>()
const contractCountRankRef = ref<InstanceType<typeof ContractCountRank>>()
const productSalesRankRef = ref<InstanceType<typeof ProductSalesRank>>()
const customerCountRankRef = ref<InstanceType<typeof CustomerCountRank>>()
const contactCountRankRef = ref<InstanceType<typeof ContactCountRank>>()
const followCountRankRef = ref<InstanceType<typeof FollowCountRank>>()
const followCustomerCountRankRef = ref<InstanceType<typeof FollowCustomerCountRank>>()

/** 搜索：刷新当前页签的排行 */
function handleQuery() {
  switch (activeTab.value) {
    case 'contractPriceRank': // 合同金额排行
      contractPriceRankRef.value?.loadData?.()
      break
    case 'receivablePriceRank': // 回款金额排行
      receivablePriceRankRef.value?.loadData?.()
      break
    case 'contractCountRank': // 签约合同排行
      contractCountRankRef.value?.loadData?.()
      break
    case 'productSalesRank': // 产品销量排行
      productSalesRankRef.value?.loadData?.()
      break
    case 'customerCountRank': // 新增客户数排行
      customerCountRankRef.value?.loadData?.()
      break
    case 'contactCountRank': // 新增联系人数排行
      contactCountRankRef.value?.loadData?.()
      break
    case 'followCountRank': // 跟进次数排行
      followCountRankRef.value?.loadData?.()
      break
    case 'followCustomerCountRank': // 跟进客户数排行
      followCustomerCountRankRef.value?.loadData?.()
      break
  }
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

watch(activeTab, () => {
  handleQuery()
})

/** 初始化 */
onMounted(async () => {
  deptList.value = handleTree(await getSimpleDeptList())
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="时间范围" prop="orderDate">
        <ElDatePicker
          v-model="queryParams.times"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
        />
      </ElFormItem>
      <ElFormItem label="归属部门" prop="deptId">
        <ElTreeSelect
          v-model="queryParams.deptId"
          :data="deptList"
          :props="defaultProps"
          check-strictly
          node-key="id"
          placeholder="请选择归属部门"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 排行数据 -->
  <ElCol>
    <ElTabs v-model="activeTab">
      <!-- 合同金额排行 -->
      <ElTabPane label="合同金额排行" name="contractPriceRank" lazy>
        <ContractPriceRank :query-params="queryParams" ref="contractPriceRankRef" />
      </ElTabPane>
      <!-- 回款金额排行 -->
      <ElTabPane label="回款金额排行" name="receivablePriceRank" lazy>
        <ReceivablePriceRank :query-params="queryParams" ref="receivablePriceRankRef" />
      </ElTabPane>
      <!-- 签约合同排行 -->
      <ElTabPane label="签约合同排行" name="contractCountRank" lazy>
        <ContractCountRank :query-params="queryParams" ref="contractCountRankRef" />
      </ElTabPane>
      <!-- 产品销量排行 -->
      <ElTabPane label="产品销量排行" name="productSalesRank" lazy>
        <ProductSalesRank :query-params="queryParams" ref="productSalesRankRef" />
      </ElTabPane>
      <!-- 新增客户数排行 -->
      <ElTabPane label="新增客户数排行" name="customerCountRank" lazy>
        <CustomerCountRank :query-params="queryParams" ref="customerCountRankRef" />
      </ElTabPane>
      <!-- 新增联系人数排行 -->
      <ElTabPane label="新增联系人数排行" name="contactCountRank" lazy>
        <ContactCountRank :query-params="queryParams" ref="contactCountRankRef" />
      </ElTabPane>
      <!-- 跟进次数排行 -->
      <ElTabPane label="跟进次数排行" name="followCountRank" lazy>
        <FollowCountRank :query-params="queryParams" ref="followCountRankRef" />
      </ElTabPane>
      <!-- 跟进客户数排行 -->
      <ElTabPane label="跟进客户数排行" name="followCustomerCountRank" lazy>
        <FollowCustomerCountRank :query-params="queryParams" ref="followCustomerCountRankRef" />
      </ElTabPane>
    </ElTabs>
  </ElCol>
</template>
