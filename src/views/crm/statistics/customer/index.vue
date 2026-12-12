<!-- 员工客户分析页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CrmStatisticsCustomerReqVO } from '@/api/crm/statistics/customer'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { useUserStore } from '@/store/modules/user'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatDateTime, beginOfDay, defaultShortcuts, endOfDay } from '@/utils/date'
import { defaultProps, handleTree } from '@/utils/tree'

import CustomerConversionStat from './modules/customer-conversion-stat.vue'
import CustomerDealCycleByArea from './modules/customer-deal-cycle-by-area.vue'
import CustomerDealCycleByProduct from './modules/customer-deal-cycle-by-product.vue'
import CustomerDealCycleByUser from './modules/customer-deal-cycle-by-user.vue'
import CustomerFollowUpSummary from './modules/customer-follow-up-summary.vue'
import CustomerFollowUpType from './modules/customer-follow-up-type.vue'
import CustomerPoolSummary from './modules/customer-pool-summary.vue'
import CustomerSummary from './modules/customer-summary.vue'

defineOptions({ name: 'CrmStatisticsCustomer' })

const queryParams = reactive<CrmStatisticsCustomerReqVO>({
  interval: 2, // WEEK, 周
  deptId: useUserStore().getUser.deptId,
  userId: undefined,
  times: [
    // 默认显示最近一周的数据
    formatDateTime(beginOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24 * 7))),
    formatDateTime(endOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24)))
  ]
})
const queryFormRef = ref<FormInstance>()
const deptList = ref<Tree[]>([])
const userList = ref<UserSimpleRespVO[]>([])

const userListByDeptId = computed(() =>
  queryParams.deptId
    ? userList.value.filter((u: UserSimpleRespVO) => u.deptId === queryParams.deptId)
    : []
)

const activeTab = ref('customerSummary')
const customerSummaryRef = ref<InstanceType<typeof CustomerSummary>>()
const followUpSummaryRef = ref<InstanceType<typeof CustomerFollowUpSummary>>()
const followUpTypeRef = ref<InstanceType<typeof CustomerFollowUpType>>()
const conversionStatRef = ref<InstanceType<typeof CustomerConversionStat>>()
const customerPoolSummaryRef = ref<InstanceType<typeof CustomerPoolSummary>>()
const dealCycleByUserRef = ref<InstanceType<typeof CustomerDealCycleByUser>>()
const dealCycleByAreaRef = ref<InstanceType<typeof CustomerDealCycleByArea>>()
const dealCycleByProductRef = ref<InstanceType<typeof CustomerDealCycleByProduct>>()

/** 搜索：刷新当前页签的统计 */
function handleQuery() {
  switch (activeTab.value) {
    case 'customerSummary': // 客户总量分析
      customerSummaryRef.value?.loadData?.()
      break
    case 'followUpSummary': // 客户跟进次数分析
      followUpSummaryRef.value?.loadData?.()
      break
    case 'followUpType': // 客户跟进方式分析
      followUpTypeRef.value?.loadData?.()
      break
    case 'conversionStat': // 客户转化率分析
      conversionStatRef.value?.loadData?.()
      break
    case 'poolSummary': // 公海客户分析
      customerPoolSummaryRef.value?.loadData?.()
      break
    case 'dealCycleByUser': // 员工客户成交周期分析
      dealCycleByUserRef.value?.loadData?.()
      break
    case 'dealCycleByArea': // 地区客户成交周期分析
      dealCycleByAreaRef.value?.loadData?.()
      break
    case 'dealCycleByProduct': // 产品客户成交周期分析
      dealCycleByProductRef.value?.loadData?.()
      break
  }
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 切换页签时刷新当前页签 */
watch(activeTab, () => {
  handleQuery()
})

/** 初始化 */
onMounted(async () => {
  deptList.value = handleTree(await getSimpleDeptList())
  userList.value = handleTree(await getSimpleUserList())
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="时间范围" prop="orderDate">
        <el-date-picker
          v-model="queryParams.times"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          @change="handleQuery"
        />
      </el-form-item>
      <el-form-item label="时间间隔" prop="interval">
        <el-select
          v-model="queryParams.interval"
          class="!w-240px"
          placeholder="间隔类型"
          @change="handleQuery"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.DATE_INTERVAL)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="归属部门" prop="deptId">
        <el-tree-select
          v-model="queryParams.deptId"
          :data="deptList"
          :props="defaultProps"
          check-strictly
          class="!w-240px"
          node-key="id"
          placeholder="请选择归属部门"
          @change="((queryParams.userId = undefined), handleQuery())"
        />
      </el-form-item>
      <el-form-item label="员工" prop="userId">
        <el-select
          v-model="queryParams.userId"
          class="!w-240px"
          clearable
          placeholder="员工"
          @change="handleQuery"
        >
          <el-option
            v-for="(user, index) in userListByDeptId"
            :key="index"
            :label="user.nickname"
            :value="user.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          查询
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 客户统计 -->
  <el-col>
    <el-tabs v-model="activeTab">
      <!-- 客户总量分析 -->
      <el-tab-pane label="客户总量分析" lazy name="customerSummary">
        <CustomerSummary ref="customerSummaryRef" :query-params="queryParams" />
      </el-tab-pane>
      <!-- 客户跟进次数分析 -->
      <el-tab-pane label="客户跟进次数分析" lazy name="followUpSummary">
        <CustomerFollowUpSummary ref="followUpSummaryRef" :query-params="queryParams" />
      </el-tab-pane>
      <!-- 客户跟进方式分析 -->
      <el-tab-pane label="客户跟进方式分析" lazy name="followUpType">
        <CustomerFollowUpType ref="followUpTypeRef" :query-params="queryParams" />
      </el-tab-pane>
      <!-- 客户转化率分析 -->
      <el-tab-pane label="客户转化率分析" lazy name="conversionStat">
        <CustomerConversionStat ref="conversionStatRef" :query-params="queryParams" />
      </el-tab-pane>
      <!-- 公海客户分析 -->
      <el-tab-pane label="公海客户分析" lazy name="poolSummary">
        <CustomerPoolSummary ref="customerPoolSummaryRef" :query-params="queryParams" />
      </el-tab-pane>
      <!-- 成交周期分析 -->
      <el-tab-pane label="员工客户成交周期分析" lazy name="dealCycleByUser">
        <CustomerDealCycleByUser ref="dealCycleByUserRef" :query-params="queryParams" />
      </el-tab-pane>
      <el-tab-pane label="地区客户成交周期分析" lazy name="dealCycleByArea">
        <CustomerDealCycleByArea ref="dealCycleByAreaRef" :query-params="queryParams" />
      </el-tab-pane>
      <el-tab-pane label="产品客户成交周期分析" lazy name="dealCycleByProduct">
        <CustomerDealCycleByProduct ref="dealCycleByProductRef" :query-params="queryParams" />
      </el-tab-pane>
    </el-tabs>
  </el-col>
</template>
