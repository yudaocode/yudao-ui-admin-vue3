<!-- 运力字段：新建派车单、改派共用，放在 ElRow 中使用 -->
<script lang="ts" setup>
import type {
  TmsDispatchDriverRespVO,
  TmsDispatchVehicleRespVO
} from '@/api/tms/dispatch/workbench'
import type { TripCapacity } from '@/views/tms/utils'

import { TmsTripOutsourcedOptions, TmsVehicleCategoryEnum } from '@/utils/constants'
import { CarrierSelect } from '@/views/tms/md/carrier/components'

import DispatchDriverSelect from './driver-select.vue'
import DispatchVehicleSelect from './vehicle-select.vue'

defineOptions({ name: 'TmsCapacityFields' })
defineProps<{
  carrierDisabled?: boolean // 是否禁止更换承运商
  disabled?: boolean // 是否禁用全部运力字段
  planDepartTime?: Date // 计划发车时间
}>()

const capacity = defineModel<TripCapacity>({ required: true })

/** 切换承运方式或承运商时，清空车辆和司机 */
function handleCarrierChange() {
  if (!capacity.value.outsourced) {
    capacity.value.carrierId = undefined
  }
  capacity.value.vehicleId = undefined
  capacity.value.trailerId = undefined
  capacity.value.driverId = undefined
}

/** 选择主车时，带出默认挂车 */
function handleVehicleChange(vehicle?: TmsDispatchVehicleRespVO) {
  capacity.value.trailerId = vehicle?.defaultTrailerId
}

/** 选择司机时，带出默认主车 */
function handleDriverChange(driver?: TmsDispatchDriverRespVO) {
  if (!capacity.value.vehicleId && driver?.defaultVehicleId) {
    capacity.value.vehicleId = driver.defaultVehicleId
  }
}
</script>

<template>
  <ElCol :span="12">
    <ElFormItem label="承运方式" prop="outsourced">
      <ElRadioGroup
        v-model="capacity.outsourced"
        :disabled="disabled || carrierDisabled"
        @change="handleCarrierChange"
      >
        <ElRadio
          v-for="item in TmsTripOutsourcedOptions"
          :key="String(item.value)"
          :value="item.value"
        >
          {{ item.label }}
        </ElRadio>
      </ElRadioGroup>
    </ElFormItem>
  </ElCol>
  <ElCol :span="12">
    <ElFormItem v-if="capacity.outsourced" label="承运商" prop="carrierId">
      <CarrierSelect
        v-model="capacity.carrierId"
        :disabled="disabled || carrierDisabled"
        @change="handleCarrierChange"
      />
    </ElFormItem>
  </ElCol>
  <ElCol :span="12">
    <ElFormItem label="主车" prop="vehicleId">
      <DispatchVehicleSelect
        v-model="capacity.vehicleId"
        :carrier-id="capacity.carrierId"
        :disabled="disabled"
        :outsourced="capacity.outsourced"
        :plan-depart-time="planDepartTime"
        :type="TmsVehicleCategoryEnum.MAIN"
        placeholder="请选择主车"
        @change="handleVehicleChange"
      />
    </ElFormItem>
  </ElCol>
  <ElCol :span="12">
    <ElFormItem label="挂车" prop="trailerId">
      <DispatchVehicleSelect
        v-model="capacity.trailerId"
        :carrier-id="capacity.carrierId"
        :disabled="disabled"
        :outsourced="capacity.outsourced"
        :plan-depart-time="planDepartTime"
        :type="TmsVehicleCategoryEnum.TRAILER"
        placeholder="甩挂时选择，按挂车核载校验"
      />
    </ElFormItem>
  </ElCol>
  <ElCol :span="12">
    <ElFormItem label="司机" prop="driverId">
      <DispatchDriverSelect
        v-model="capacity.driverId"
        :carrier-id="capacity.carrierId"
        :disabled="disabled"
        :outsourced="capacity.outsourced"
        :plan-depart-time="planDepartTime"
        placeholder="请选择司机"
        @change="handleDriverChange"
      />
    </ElFormItem>
  </ElCol>
</template>
