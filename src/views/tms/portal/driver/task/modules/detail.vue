<!-- 司机端出车任务详情弹窗：发车、到站、完成本站、上传回单 -->
<script lang="ts" setup>
import type {
  DriverPortalCargoRespVO,
  DriverPortalStopRespVO,
  DriverPortalTaskRespVO
} from '@/api/tms/portal/driver/task'

import { arriveDriverStop, departDriverTask, getDriverTask } from '@/api/tms/portal/driver/task'
import {
  DICT_TYPE,
  TmsReceiptStatusEnum,
  TmsTripStatusEnum,
  TmsTripStopStatusEnum,
  TmsTripStopTypeEnum
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatMeasure } from '@/views/tms/utils'

import DriverCompleteForm from './complete-form.vue'
import DriverPodForm from './pod-form.vue'

defineOptions({ name: 'TmsDriverPortalTaskDetail' })
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<DriverPortalTaskRespVO>()
const completeFormRef = ref<InstanceType<typeof DriverCompleteForm>>()
const podFormRef = ref<InstanceType<typeof DriverPodForm>>()
const cargos = computed(() => {
  const cargoMap = new Map<number, DriverPortalCargoRespVO>()
  detailData.value?.stops
    .flatMap((stop) => stop.cargos)
    .forEach((cargo) => cargoMap.set(cargo.orderId, cargo))
  return [...cargoMap.values()]
}) // 配载货物，同一订单的装货站、卸货站只展示一次

/** 加载详情 */
async function loadDetail(id: number) {
  loading.value = true
  try {
    const data = await getDriverTask(id)
    if (!data) {
      message.error('出车任务不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  await loadDetail(id)
}

/** 操作成功后刷新，并通知父组件 */
async function handleSuccess() {
  emit('change')
  await loadDetail(detailData.value!.tripId)
}

/** 发车 */
async function handleDepart() {
  const { tripId, vehiclePlate } = detailData.value!
  try {
    await message.confirm(`${vehiclePlate} 现在发车？发车后不能撤回。`)
  } catch {
    return
  }
  // 发起发车
  await departDriverTask({ tripId })
  message.success('发车成功')
  // 刷新详情
  await handleSuccess()
}

/** 到达打卡 */
async function handleArrive(stop: DriverPortalStopRespVO) {
  try {
    await message.confirm(`已到达第 ${stop.sort} 站：${stop.address}？`)
  } catch {
    return
  }
  // 发起到达
  await arriveDriverStop({ tripId: detailData.value!.tripId, stopId: stop.stopId })
  message.success('到达成功')
  // 刷新详情
  await handleSuccess()
}

/** 完成本站装卸 */
function handleComplete(stop: DriverPortalStopRespVO) {
  return completeFormRef.value?.open(detailData.value!.tripId, stop)
}

/** 上传回单 */
function handlePod(stop: DriverPortalStopRespVO, cargo: DriverPortalCargoRespVO) {
  return podFormRef.value?.open(detailData.value!.tripId, stop.stopId, cargo)
}

/** 是否为当前应作业的站点 */
function isNextStop(stop: DriverPortalStopRespVO) {
  return (
    detailData.value?.portalStatus === TmsTripStatusEnum.RUNNING &&
    detailData.value.nextStopId === stop.stopId
  )
}

/** 是否可以上传回单：卸货站已完成，并且回单未核收 */
function canUpload(stop: DriverPortalStopRespVO, cargo: DriverPortalCargoRespVO) {
  return (
    stop.stopType === TmsTripStopTypeEnum.UNLOAD &&
    stop.status === TmsTripStopStatusEnum.FINISHED &&
    cargo.podStatus != null &&
    cargo.podStatus !== TmsReceiptStatusEnum.AUDITED &&
    cargo.podStatus !== TmsReceiptStatusEnum.EXEMPTED
  )
}

/** 供父组件打开出车任务详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="出车任务详情" width="980px">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <!-- 任务信息 -->
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ detailData.tripNo }}</span>
          <DictTag :type="DICT_TYPE.TMS_TRIP_STATUS" :value="detailData.portalStatus" />
          <ElButton
            v-if="detailData.portalStatus === TmsTripStatusEnum.PENDING_DEPART"
            v-hasPermi="['tms:portal-driver-task:operate']"
            class="ml-auto"
            type="primary"
            @click="handleDepart"
          >
            发车
          </ElButton>
        </div>
        <ElDescriptions :column="2" border>
          <ElDescriptionsItem label="主车">{{ detailData.vehiclePlate }}</ElDescriptionsItem>
          <ElDescriptionsItem label="站点进度">
            {{ `${detailData.finishedStopCount} / ${detailData.stopCount}` }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="始发城市">{{ detailData.originCity }}</ElDescriptionsItem>
          <ElDescriptionsItem label="目的城市">{{ detailData.destinationCity }}</ElDescriptionsItem>
          <ElDescriptionsItem label="计划发车时间">
            {{ formatDateTime(detailData.planDepartTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="实际发车时间">
            {{ formatDateTime(detailData.departTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <!-- 配载货物 -->
        <div class="mb-12px mt-16px font-bold">配载货物</div>
        <ElTable :data="cargos" border>
          <ElTableColumn align="center" label="订单号" prop="orderNo" min-width="180" />
          <ElTableColumn align="center" label="货物名称" prop="goodsName" min-width="140" />
          <ElTableColumn align="center" label="货物类型" prop="goodsType" width="110">
            <template #default="{ row }">
              <DictTag :type="DICT_TYPE.TMS_GOODS_TYPE" :value="row.goodsType" />
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="装载量" prop="quantity" width="130">
            <template #default="{ row }">
              {{ formatMeasure(row.quantity, row.measureType) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="件数" prop="count" width="90" />
          <ElTableColumn align="center" label="结算提醒" width="160">
            <template #default="{ row }">
              <ElTag v-if="row.collectOnDelivery" type="warning">到付单，请联系调度</ElTag>
            </template>
          </ElTableColumn>
        </ElTable>
        <!-- 经停站 -->
        <div class="mb-12px mt-16px font-bold">经停站</div>
        <ElCard
          v-for="stop in detailData.stops"
          :key="stop.stopId"
          :class="{ '!border-[var(--el-color-primary)]': isNextStop(stop) }"
          class="mb-12px"
          shadow="never"
        >
          <div class="flex items-center gap-8px">
            <span class="font-bold">第 {{ stop.sort }} 站</span>
            <DictTag :type="DICT_TYPE.TMS_TRIP_STOP_TYPE" :value="stop.stopType" />
            <DictTag :type="DICT_TYPE.TMS_TRIP_STOP_STATUS" :value="stop.status" />
            <div v-if="isNextStop(stop)" class="ml-auto">
              <ElButton
                v-if="stop.status === TmsTripStopStatusEnum.PENDING"
                v-hasPermi="['tms:portal-driver-task:operate']"
                type="primary"
                @click="handleArrive(stop)"
              >
                到达打卡
              </ElButton>
              <ElButton
                v-if="stop.status === TmsTripStopStatusEnum.ARRIVED"
                v-hasPermi="['tms:portal-driver-task:operate']"
                type="success"
                @click="handleComplete(stop)"
              >
                装卸完成
              </ElButton>
            </div>
          </div>
          <div class="mt-8px">{{ stop.address }}</div>
          <div class="mt-4px flex gap-16px text-12px text-gray-500">
            <span>{{ stop.contactName }} {{ stop.contactPhone }}</span>
            <span v-if="stop.arriveTime">到达 {{ formatDateTime(stop.arriveTime) }}</span>
            <span v-if="stop.finishTime">完成 {{ formatDateTime(stop.finishTime) }}</span>
          </div>
          <div
            v-for="cargo in stop.cargos"
            :key="cargo.orderId"
            class="mt-8px flex flex-wrap items-center gap-8px rounded-4px bg-[var(--el-fill-color-light)] px-12px py-8px"
          >
            <span>{{ cargo.orderNo }}</span>
            <span>{{ cargo.goodsName }}</span>
            <span>{{ formatMeasure(cargo.quantity, cargo.measureType) }}</span>
            <template v-if="stop.stopType === TmsTripStopTypeEnum.UNLOAD">
              <DictTag :type="DICT_TYPE.TMS_RECEIPT_STATUS" :value="cargo.podStatus ?? ''" />
              <span v-if="cargo.podRemark" class="text-[var(--el-color-danger)]">
                驳回原因：{{ cargo.podRemark }}
              </span>
              <ElButton
                v-if="canUpload(stop, cargo)"
                v-hasPermi="['tms:portal-driver-task:upload']"
                class="ml-auto"
                link
                type="primary"
                @click="handlePod(stop, cargo)"
              >
                {{ cargo.podUploaded ? '重传回单' : '上传回单' }}
              </ElButton>
            </template>
          </div>
        </ElCard>
      </template>
    </div>
  </Dialog>

  <!-- 完成本站 -->
  <DriverCompleteForm ref="completeFormRef" @success="handleSuccess" />
  <!-- 上传回单 -->
  <DriverPodForm ref="podFormRef" @success="handleSuccess" />
</template>
