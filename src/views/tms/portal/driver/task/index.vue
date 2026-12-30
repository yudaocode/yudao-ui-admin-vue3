<!-- 司机端出车任务列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  DriverPortalTaskPageReqVO,
  DriverPortalTaskPageRespVO
} from '@/api/tms/portal/driver/task'

import { departDriverTask, getDriverTaskPage } from '@/api/tms/portal/driver/task'
import { DICT_TYPE, TmsDriverTaskTabOptions, TmsTripStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import DriverTaskDetail from './modules/detail.vue'

defineOptions({ name: 'TmsDriverPortalTask' })

const message = useMessage()

const loading = ref(true)
const list = ref<DriverPortalTaskPageRespVO[]>([])
const total = ref(0)
const queryParams = reactive<DriverPortalTaskPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  tab: undefined
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof DriverTaskDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDriverTaskPage(queryParams)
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

/** 查看出车任务详情 */
function handleDetail(tripId: number) {
  detailRef.value?.open(tripId)
}

/** 发车 */
async function handleDepart(row: DriverPortalTaskPageRespVO) {
  try {
    await message.confirm(`${row.vehiclePlate} 现在发车？发车后不能撤回。`)
  } catch {
    return
  }
  // 发起发车
  await departDriverTask({ tripId: row.tripId })
  message.success('发车成功')
  // 刷新列表
  await handleRefresh()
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
      label-width="68px"
    >
      <ElFormItem label="状态" prop="tab">
        <ElSelect v-model="queryParams.tab" class="!w-240px" clearable placeholder="请选择状态">
          <ElOption
            v-for="item in TmsDriverTaskTabOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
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
    <ElTable
      v-loading="loading"
      :data="list"
      :stripe="true"
      empty-text="暂无出车任务，账号绑定司机后才能查看"
    >
      <ElTableColumn align="center" label="派车单号" prop="tripNo" min-width="180">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.tripId)">
            {{ row.tripNo }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="portalStatus" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_TRIP_STATUS" :value="row.portalStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="主车" prop="vehiclePlate" min-width="120" />
      <ElTableColumn align="center" label="始发城市" prop="originCity" min-width="120" />
      <ElTableColumn align="center" label="目的城市" prop="destinationCity" min-width="120" />
      <ElTableColumn align="center" label="计划发车时间" prop="planDepartTime" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.planDepartTime) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="站点进度" width="100">
        <template #default="{ row }">
          {{ `${row.finishedStopCount} / ${row.stopCount}` }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="120">
        <template #default="{ row }">
          <ElButton
            v-if="row.portalStatus === TmsTripStatusEnum.PENDING_DEPART"
            v-hasPermi="['tms:portal-driver-task:operate']"
            link
            type="primary"
            @click="handleDepart(row)"
          >
            发车
          </ElButton>
          <ElButton link type="primary" @click="handleDetail(row.tripId)">查看</ElButton>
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

  <!-- 任务详情 -->
  <DriverTaskDetail ref="detailRef" @change="handleRefresh" />
</template>
