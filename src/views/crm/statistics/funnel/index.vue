<!-- 销售漏斗分析页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CrmBusinessStatusRespVO } from '@/api/crm/business/status'
import type { CrmStatisticsFunnelReqVO } from '@/api/crm/statistics/funnel'

import { getSimpleBusinessStatusTypeList } from '@/api/crm/business/status'
import { useUserStore } from '@/store/modules/user'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatDateTime, beginOfDay, defaultShortcuts, endOfDay } from '@/utils/date'

import { DeptUserSelect } from '../components'
import BusinessInversionRateSummary from './modules/business-inversion-rate-summary.vue'
import BusinessSummary from './modules/business-summary.vue'
import FunnelBusiness from './modules/funnel-business.vue'

defineOptions({ name: 'CrmStatisticsFunnel' })

const queryParams = reactive<CrmStatisticsFunnelReqVO>({
  interval: 2, // WEEK, 周
  deptId: useUserStore().getUser.deptId,
  userId: undefined,
  statusTypeId: undefined,
  times: [
    // 默认显示最近一周的数据
    formatDateTime(beginOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24 * 7))),
    formatDateTime(endOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24)))
  ]
})
const queryFormRef = ref<FormInstance>()
const statusTypeList = ref<CrmBusinessStatusRespVO[]>([]) // 商机状态组列表

const activeTab = ref('funnelRef')
const funnelRef = ref<InstanceType<typeof FunnelBusiness>>()
const businessSummaryRef = ref<InstanceType<typeof BusinessSummary>>()
const businessInversionRateSummaryRef = ref<InstanceType<typeof BusinessInversionRateSummary>>()

/** 搜索：刷新当前页签的统计 */
function handleQuery() {
  switch (activeTab.value) {
    case 'funnelRef': // 销售漏斗分析
      funnelRef.value?.loadData?.()
      break
    case 'businessSummaryRef': // 新增商机分析
      businessSummaryRef.value?.loadData?.()
      break
    case 'businessInversionRateSummaryRef': // 商机转化率分析
      businessInversionRateSummaryRef.value?.loadData?.()
      break
  }
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  queryParams.statusTypeId = statusTypeList.value[0]?.id
  handleQuery()
}

watch(activeTab, () => {
  handleQuery()
})

/** 初始化 */
onMounted(async () => {
  statusTypeList.value = await getSimpleBusinessStatusTypeList()
  queryParams.statusTypeId = statusTypeList.value[0]?.id
  handleQuery()
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="时间范围" prop="times">
        <ElDatePicker
          v-model="queryParams.times"
          :clearable="false"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          @change="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="时间间隔" prop="interval">
        <ElSelect
          v-model="queryParams.interval"
          class="!w-240px"
          placeholder="间隔类型"
          @change="handleQuery"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.DATE_INTERVAL)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="商机组" prop="statusTypeId">
        <ElSelect
          v-model="queryParams.statusTypeId"
          class="!w-240px"
          clearable
          placeholder="请选择商机组"
          @change="handleQuery"
        >
          <ElOption
            v-for="item in statusTypeList"
            :key="item.id"
            :label="item.name"
            :value="item.id!"
          />
        </ElSelect>
      </ElFormItem>
      <DeptUserSelect
        v-model:dept-id="queryParams.deptId"
        v-model:user-id="queryParams.userId"
        @change="handleQuery"
      />
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          查询
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 销售漏斗统计 -->
  <ElCol>
    <ElTabs v-model="activeTab">
      <ElTabPane label="销售漏斗分析" lazy name="funnelRef">
        <FunnelBusiness ref="funnelRef" :query-params="queryParams" />
      </ElTabPane>
      <ElTabPane label="新增商机分析" lazy name="businessSummaryRef">
        <BusinessSummary ref="businessSummaryRef" :query-params="queryParams" />
      </ElTabPane>
      <ElTabPane label="商机转化率分析" lazy name="businessInversionRateSummaryRef">
        <BusinessInversionRateSummary
          ref="businessInversionRateSummaryRef"
          :query-params="queryParams"
        />
      </ElTabPane>
    </ElTabs>
  </ElCol>
</template>
