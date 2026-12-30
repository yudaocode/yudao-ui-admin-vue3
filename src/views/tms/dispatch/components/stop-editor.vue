<!-- 经停站编排：拖拽调整顺序，先装后卸 -->
<script lang="ts" setup>
import type { TmsTripStopCreateReqVO } from '@/api/tms/dispatch/workbench'

import draggable from 'vuedraggable'

import { DICT_TYPE } from '@/utils/constants'
import { isStopOrderValid } from '@/views/tms/utils'

/** 经停站：预览和详情会带出地区名称 */
type TripStop = TmsTripStopCreateReqVO & { areaName?: string }

defineOptions({ name: 'TmsStopEditor' })
const props = defineProps<{
  orderNoMap: Record<number, string> // 订单号，key 为订单编号
}>()

const stops = defineModel<TripStop[]>({ required: true })

const message = useMessage()

/** 本站关联的订单号 */
function formatOrderNos(orderIds: number[]) {
  return orderIds.map((id) => props.orderNoMap[id] || id).join('、')
}

/** 调整顺序；卸货站早于装货站时，恢复原顺序 */
function handleSort(value: TripStop[]) {
  if (!isStopOrderValid(value)) {
    message.error('订单的卸货站不能早于装货站')
    // 触发重新渲染，恢复原顺序
    stops.value = [...stops.value]
    return
  }
  stops.value = value
}

/** 上移或下移站点 */
function handleMove(index: number, offset: number) {
  const value = [...stops.value]
  const [stop] = value.splice(index, 1)
  value.splice(index + offset, 0, stop)
  handleSort(value)
}
</script>

<template>
  <draggable
    :item-key="(stop: TripStop) => `${stop.type}_${stop.areaId}_${stop.address}`"
    :model-value="stops"
    handle=".tms-stop-handle"
    @update:model-value="handleSort"
  >
    <template #item="{ element, index }">
      <div class="mb-8px flex items-center gap-12px border rounded-4px border-solid p-12px">
        <Icon class="tms-stop-handle cursor-move" icon="ep:rank" />
        <span class="whitespace-nowrap font-bold">第 {{ index + 1 }} 站</span>
        <DictTag :type="DICT_TYPE.TMS_TRIP_STOP_TYPE" :value="element.type" />
        <div class="flex-1">
          <div>{{ element.areaName }} {{ element.address }}</div>
          <div class="text-12px text-gray-500">
            {{ element.contactName }} {{ element.contactMobile }} ·
            <span>关联订单：{{ formatOrderNos(element.orderIds) }}</span>
          </div>
        </div>
        <ElDatePicker
          v-model="element.planArriveTime"
          class="!w-190px"
          placeholder="计划到达时间"
          type="datetime"
          value-format="x"
        />
        <ElButton :disabled="index === 0" link type="primary" @click="handleMove(index, -1)">
          上移
        </ElButton>
        <ElButton
          :disabled="index === stops.length - 1"
          link
          type="primary"
          @click="handleMove(index, 1)"
        >
          下移
        </ElButton>
      </div>
    </template>
  </draggable>
</template>
