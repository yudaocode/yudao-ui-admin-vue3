<!-- TMS 在途跟踪列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsTrackTripPageReqVO, TmsTrackTripRespVO } from '@/api/tms/transit/track'

import { getTrackTripPage } from '@/api/tms/transit/track'
import { DICT_TYPE, TmsExceptionReportSourceEnum, TmsTripStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { CustomerSelect } from '@/views/tms/md/customer/components'

import { ExceptionReportForm } from '../exception/components'
import TrackDetail from './modules/detail.vue'
import TrackEventForm from './modules/event-form.vue'
import TrackSignForm from './modules/sign-form.vue'

defineOptions({ name: 'TmsTrackEvent' })

const loading = ref(true)
const list = ref<TmsTrackTripRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsTrackTripPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  keyword: undefined,
  vehicleNo: undefined,
  customerId: undefined,
  operatorSource: undefined,
  status: undefined,
  delayed: undefined
})
const queryFormRef = ref<FormInstance>()
const activeTab = ref('all')
const statusOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.TMS_TRIP_STATUS).filter(
    (dict) => dict.value !== TmsTripStatusEnum.CANCELED
  )
) // 已作废的车次不跟踪
const eventFormRef = ref<InstanceType<typeof TrackEventForm>>()
const signFormRef = ref<InstanceType<typeof TrackSignForm>>()
const exceptionFormRef = ref<InstanceType<typeof ExceptionReportForm>>()
const detailRef = ref<InstanceType<typeof TrackDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTrackTripPage(queryParams)
    list.value = data.list
    total.value = data.total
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

/** 切换页签：按状态或停滞超时筛选 */
function handleTabChange() {
  queryParams.delayed = activeTab.value === 'delayed' ? true : undefined
  queryParams.status =
    activeTab.value === 'all' || activeTab.value === 'delayed' ? undefined : Number(activeTab.value)
  handleQuery()
}

/** 上报在途节点 */
function handleEvent(row: TmsTrackTripRespVO) {
  return eventFormRef.value?.open(row)
}

/** 登记签收 */
function handleSign(id: number) {
  return signFormRef.value?.open(id)
}

/** 上报异常 */
function handleException(tripId: number) {
  return exceptionFormRef.value?.open({ tripId })
}

/** 查看在途跟踪详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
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
      <ElFormItem label="派车/订单" prop="keyword">
        <ElInput
          v-model="queryParams.keyword"
          class="!w-240px"
          clearable
          placeholder="请输入派车/订单"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="主车车牌" prop="vehicleNo">
        <ElInput
          v-model="queryParams.vehicleNo"
          class="!w-240px"
          clearable
          placeholder="请输入主车车牌"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="货主" prop="customerId">
        <CustomerSelect v-model="queryParams.customerId" class="!w-240px" include-disabled />
      </ElFormItem>
      <ElFormItem label="打卡来源" prop="operatorSource">
        <ElSelect
          v-model="queryParams.operatorSource"
          class="!w-240px"
          clearable
          placeholder="请选择打卡来源"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_EXCEPTION_REPORT_SOURCE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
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

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeTab" @tab-change="handleTabChange">
      <ElTabPane label="全部" name="all" />
      <ElTabPane
        v-for="dict in statusOptions"
        :key="dict.value"
        :label="dict.label"
        :name="String(dict.value)"
      />
      <ElTabPane label="停滞预警" name="delayed" />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn label="派车单号" min-width="180">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
          <div class="text-12px text-gray-500">
            {{ row.orderCount }} 票 · {{ row.carrierName || '自营' }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_TRIP_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="车辆 / 司机" min-width="160">
        <template #default="{ row }">
          <div>{{ row.vehicleNo }}</div>
          <div class="text-12px text-gray-500">{{ row.driverName }} {{ row.driverMobile }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="路线 / 站点" min-width="200">
        <template #default="{ row }">
          <div>{{ row.routeSummary }}</div>
          <div class="text-12px text-gray-500">
            站点 {{ row.finishedStopCount }} / {{ row.stopCount }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="最新节点" min-width="220">
        <template #default="{ row }">
          <template v-if="row.latestEventType">
            <div>
              {{ getDictLabel(DICT_TYPE.TMS_TRACK_EVENT_TYPE, row.latestEventType) }}
              {{ row.latestAddress }}
            </div>
            <div class="text-12px text-gray-500">{{ formatDateTime(row.latestEventTime) }}</div>
          </template>
          <span v-else class="text-gray-500">
            暂无节点，计划 {{ formatDateTime(row.planDepartTime) }} 发车
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="来源 / 预警" width="140">
        <template #default="{ row }">
          <div class="flex flex-col items-center gap-4px">
            <ElTag
              v-if="row.latestOperatorSource"
              :type="
                row.latestOperatorSource === TmsExceptionReportSourceEnum.DISPATCHER
                  ? 'warning'
                  : 'primary'
              "
            >
              {{ getDictLabel(DICT_TYPE.TMS_EXCEPTION_REPORT_SOURCE, row.latestOperatorSource) }}
            </ElTag>
            <ElTag v-if="row.delayed" type="danger">停滞超时</ElTag>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="220">
        <template #default="{ row }">
          <ElButton
            v-if="
              row.status === TmsTripStatusEnum.RUNNING || row.status === TmsTripStatusEnum.FINISHED
            "
            v-hasPermi="['tms:track-event:create']"
            link
            type="primary"
            @click="handleEvent(row)"
          >
            上报节点
          </ElButton>
          <ElButton
            v-if="row.status === TmsTripStatusEnum.RUNNING"
            v-hasPermi="['tms:track-event:sign']"
            link
            type="primary"
            @click="handleSign(row.id)"
          >
            签收
          </ElButton>
          <ElButton
            v-if="row.status !== TmsTripStatusEnum.CANCELED"
            v-hasPermi="['tms:exception:create']"
            link
            type="warning"
            @click="handleException(row.id)"
          >
            报异常
          </ElButton>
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
  </ContentWrap>

  <!-- 上报节点 -->
  <TrackEventForm ref="eventFormRef" @success="handleRefresh" />
  <!-- 签收登记 -->
  <TrackSignForm ref="signFormRef" @success="handleRefresh" />
  <!-- 上报异常 -->
  <ExceptionReportForm ref="exceptionFormRef" @success="handleRefresh" />
  <!-- 跟踪详情 -->
  <TrackDetail ref="detailRef" />
</template>
