<!-- 员工业绩分析页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { useUserStore } from '@/store/modules/user'
import { formatDateTime, beginOfDay, endOfDay } from '@/utils/date'
import { defaultProps, handleTree } from '@/utils/tree'

import ContractCountPerformance from './modules/contract-count-performance.vue'
import ContractPricePerformance from './modules/contract-price-performance.vue'
import ContractSummary from './modules/contract-summary.vue'
import ReceivablePricePerformance from './modules/receivable-price-performance.vue'

defineOptions({ name: 'CrmStatisticsPerformance' })

const queryParams = reactive({
  deptId: useUserStore().getUser.deptId,
  userId: undefined,
  times: [
    formatDateTime(beginOfDay(new Date(new Date().getFullYear(), 0, 1))),
    formatDateTime(endOfDay(new Date(new Date().getFullYear(), 11, 31)))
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

const activeTab = ref('ContractCountPerformance')
const ContractCountPerformanceRef = ref<InstanceType<typeof ContractCountPerformance>>()
const ContractPricePerformanceRef = ref<InstanceType<typeof ContractPricePerformance>>()
const ReceivablePricePerformanceRef = ref<InstanceType<typeof ReceivablePricePerformance>>()
const ContractSummaryRef = ref<InstanceType<typeof ContractSummary>>()

/** 搜索：按所选年份刷新当前页签的统计 */
function handleQuery() {
  // 时间范围取所选年份的全年
  const selectYear = parseInt(queryParams.times[0])
  queryParams.times[0] = formatDateTime(beginOfDay(new Date(selectYear, 0, 1)))
  queryParams.times[1] = formatDateTime(endOfDay(new Date(selectYear, 11, 31)))

  switch (activeTab.value) {
    case 'ContractCountPerformance': // 员工合同数量统计
      ContractCountPerformanceRef.value?.loadData?.()
      break
    case 'ContractPricePerformance': // 员工合同金额统计
      ContractPricePerformanceRef.value?.loadData?.()
      break
    case 'ReceivablePricePerformance': // 员工回款金额统计
      ReceivablePricePerformanceRef.value?.loadData?.()
      break
    case 'ContractSummary': // 合同汇总表
      ContractSummaryRef.value?.loadData?.()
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
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="选择年份" prop="orderDate">
        <el-date-picker
          v-model="queryParams.times[0]"
          class="!w-240px"
          type="year"
          value-format="YYYY"
        />
      </el-form-item>
      <el-form-item label="归属部门" prop="deptId">
        <el-tree-select
          v-model="queryParams.deptId"
          class="!w-240px"
          :data="deptList"
          :props="defaultProps"
          check-strictly
          node-key="id"
          placeholder="请选择归属部门"
          @change="queryParams.userId = undefined"
        />
      </el-form-item>
      <el-form-item label="员工" prop="userId">
        <el-select v-model="queryParams.userId" class="!w-240px" placeholder="员工" clearable>
          <el-option
            v-for="(user, index) in userListByDeptId"
            :label="user.nickname"
            :value="user.id"
            :key="index"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"> <Icon icon="ep:search" class="mr-5px" /> 搜索 </el-button>
        <el-button @click="handleReset"> <Icon icon="ep:refresh" class="mr-5px" /> 重置 </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 员工业绩统计 -->
  <el-col>
    <el-tabs v-model="activeTab">
      <!-- 员工合同统计 -->
      <el-tab-pane label="员工合同数量统计" name="ContractCountPerformance" lazy>
        <ContractCountPerformance :query-params="queryParams" ref="ContractCountPerformanceRef" />
      </el-tab-pane>
      <!-- 员工合同金额统计 -->
      <el-tab-pane label="员工合同金额统计" name="ContractPricePerformance" lazy>
        <ContractPricePerformance :query-params="queryParams" ref="ContractPricePerformanceRef" />
      </el-tab-pane>
      <!-- 员工回款金额统计 -->
      <el-tab-pane label="员工回款金额统计" name="ReceivablePricePerformance" lazy>
        <ReceivablePricePerformance
          :query-params="queryParams"
          ref="ReceivablePricePerformanceRef"
        />
      </el-tab-pane>
      <!-- 合同汇总表 -->
      <el-tab-pane label="合同汇总表" name="ContractSummary" lazy>
        <ContractSummary :query-params="queryParams" ref="ContractSummaryRef" />
      </el-tab-pane>
    </el-tabs>
  </el-col>
</template>
