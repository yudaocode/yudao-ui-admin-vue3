<!-- TMS 车辆详情弹窗：可派结论、基本信息、证照 -->
<script lang="ts" setup>
import type { TmsVehicleRespVO } from '@/api/tms/md/vehicle'

import { getVehicle } from '@/api/tms/md/vehicle'
import { DICT_TYPE, TmsCertOwnerTypeEnum, TmsVehicleCategoryEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatCount } from '@/utils/number'
import { checkPermi } from '@/utils/permission'
import { CertPanel } from '@/views/tms/md/cert/components'

defineOptions({ name: 'TmsVehicleDetail' })
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref('basic')
const detailData = ref<TmsVehicleRespVO>()

/** 打开弹窗，可指定默认页签 */
async function open(id: number, tab = 'basic') {
  dialogVisible.value = true
  activeTab.value = tab
  detailData.value = undefined
  loading.value = true
  try {
    await loadDetail(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 加载车辆 */
async function loadDetail(id: number) {
  const data = await getVehicle(id)
  if (!data) {
    message.error('车辆不存在')
    dialogVisible.value = false
    return
  }
  detailData.value = data
}

/** 证照变更后，重新计算可派结论 */
async function handleCertChange() {
  await loadDetail(detailData.value!.id)
  emit('change')
}

/** 供父组件打开车辆详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="detailData?.plateNo || '车辆详情'" width="960px">
    <div v-loading="loading">
      <template v-if="detailData">
        <ElAlert
          :closable="false"
          :description="detailData.reasons?.join('；')"
          :title="detailData.dispatchable ? '当前可派' : '当前禁派'"
          :type="
            !detailData.dispatchable ? 'error' : detailData.reasons?.length ? 'warning' : 'success'
          "
          class="!mb-12px"
          show-icon
        />
        <ElTabs v-model="activeTab">
          <ElTabPane label="基本信息" name="basic">
            <ElDescriptions :column="2" border>
              <ElDescriptionsItem label="车牌号">{{ detailData.plateNo }}</ElDescriptionsItem>
              <ElDescriptionsItem label="车牌颜色">
                <DictTag :type="DICT_TYPE.TMS_PLATE_COLOR" :value="detailData.plateColor" />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="类别">
                <DictTag
                  :type="DICT_TYPE.TMS_VEHICLE_CATEGORY"
                  :value="detailData.vehicleCategory"
                />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="归属">
                <DictTag :type="DICT_TYPE.TMS_OWNERSHIP_TYPE" :value="detailData.ownershipType" />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="承运商">{{ detailData.carrierName }}</ElDescriptionsItem>
              <ElDescriptionsItem label="车型">
                <DictTag :type="DICT_TYPE.TMS_VEHICLE_TYPE" :value="detailData.vehicleType" />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="车长(米)">
                {{ detailData.vehicleLength }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="核载吨位(吨)">
                {{ formatCount(detailData.loadWeight) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="核载方数(方)">
                {{ formatCount(detailData.loadVolume) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="总质量(吨)">
                {{ formatCount(detailData.grossWeight) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="准牵引质量(吨)">
                {{ formatCount(detailData.tractionWeight) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="默认挂车">
                {{ detailData.defaultTrailerPlateNo }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="车辆识别代号">{{ detailData.vin }}</ElDescriptionsItem>
              <ElDescriptionsItem label="状态">
                <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="创建时间">
                {{ formatDateTime(detailData.createTime) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="备注">{{ detailData.remark }}</ElDescriptionsItem>
            </ElDescriptions>
          </ElTabPane>
          <ElTabPane v-if="checkPermi(['tms:cert:query'])" label="证照" name="cert">
            <CertPanel
              :owner-id="detailData.id"
              :owner-type="TmsCertOwnerTypeEnum.VEHICLE"
              :trailer="detailData.vehicleCategory === TmsVehicleCategoryEnum.TRAILER"
              @change="handleCertChange"
            />
          </ElTabPane>
        </ElTabs>
      </template>
    </div>
  </Dialog>
</template>
