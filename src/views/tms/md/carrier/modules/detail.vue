<!-- TMS 承运商详情弹窗：基本信息、资质证照、外协车辆、外协司机 -->
<script lang="ts" setup>
import type { TmsCarrierRespVO } from '@/api/tms/md/carrier'
import type { TmsDriverRespVO } from '@/api/tms/md/driver'
import type { TmsVehicleRespVO } from '@/api/tms/md/vehicle'

import { getCarrier } from '@/api/tms/md/carrier'
import { getSimpleDriverList } from '@/api/tms/md/driver'
import { getSimpleVehicleList } from '@/api/tms/md/vehicle'
import {
  CommonStatusEnum,
  DICT_TYPE,
  TmsCertOwnerTypeEnum,
  TmsOwnershipTypeEnum
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { CertPanel } from '@/views/tms/md/cert/components'

defineOptions({ name: 'TmsCarrierDetail' })
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref('basic')
const detailData = ref<TmsCarrierRespVO>()
const vehicleList = ref<TmsVehicleRespVO[]>([])
const driverList = ref<TmsDriverRespVO[]>([])

/** 打开弹窗，可指定默认页签 */
async function open(id: number, tab = 'basic') {
  dialogVisible.value = true
  activeTab.value = tab
  detailData.value = undefined
  loading.value = true
  try {
    await loadDetail(id)
    if (!detailData.value) {
      return
    }
    // 车辆只展示启用项，司机包含停用项
    ;[vehicleList.value, driverList.value] = await Promise.all([
      getSimpleVehicleList(undefined, TmsOwnershipTypeEnum.OUTSOURCE, id, CommonStatusEnum.ENABLE),
      getSimpleDriverList(TmsOwnershipTypeEnum.OUTSOURCE, id)
    ])
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 加载承运商 */
async function loadDetail(id: number) {
  const data = await getCarrier(id)
  if (!data) {
    message.error('承运商不存在')
    dialogVisible.value = false
    return
  }
  detailData.value = data
}

/** 变更后刷新详情和列表 */
async function handleChange() {
  await loadDetail(detailData.value!.id)
  emit('change')
}

/** 供父组件打开承运商详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="detailData?.name || '承运商详情'" width="960px">
    <div v-loading="loading">
      <ElTabs v-if="detailData" v-model="activeTab">
        <ElTabPane label="基本信息" name="basic">
          <ElDescriptions :column="2" border>
            <ElDescriptionsItem label="承运商编码">{{ detailData.code }}</ElDescriptionsItem>
            <ElDescriptionsItem label="类型">
              <DictTag :type="DICT_TYPE.TMS_CARRIER_TYPE" :value="detailData.carrierType" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="信用代码">{{ detailData.taxNo }}</ElDescriptionsItem>
            <ElDescriptionsItem label="联系人">{{ detailData.contactName }}</ElDescriptionsItem>
            <ElDescriptionsItem label="联系手机">{{ detailData.contactMobile }}</ElDescriptionsItem>
            <ElDescriptionsItem label="结算方式">
              <DictTag
                :type="DICT_TYPE.TMS_SETTLEMENT_METHOD"
                :value="detailData.settlementMethod"
              />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="账期天数">
              {{ detailData.accountPeriodDays ? `${detailData.accountPeriodDays} 天` : '' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="状态">
              <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="收款户名">
              {{ detailData.bankAccountName }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="开户行">{{ detailData.bankName }}</ElDescriptionsItem>
            <ElDescriptionsItem label="收款账号">{{ detailData.bankAccount }}</ElDescriptionsItem>
            <ElDescriptionsItem label="创建时间">
              {{ formatDateTime(detailData.createTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="备注">{{ detailData.remark }}</ElDescriptionsItem>
          </ElDescriptions>
        </ElTabPane>
        <ElTabPane v-if="checkPermi(['tms:cert:query'])" label="资质证照" name="cert">
          <CertPanel
            :owner-id="detailData.id"
            :owner-type="TmsCertOwnerTypeEnum.CARRIER"
            @change="handleChange"
          />
        </ElTabPane>
        <ElTabPane :label="`外协车辆（${vehicleList.length}）`" name="vehicle">
          <ElTable :data="vehicleList" border>
            <ElTableColumn align="center" label="车牌号" prop="plateNo" min-width="130" />
            <ElTableColumn align="center" label="类别" prop="vehicleCategory" width="100">
              <template #default="{ row }">
                <DictTag :type="DICT_TYPE.TMS_VEHICLE_CATEGORY" :value="row.vehicleCategory" />
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="车型" prop="vehicleType" width="110">
              <template #default="{ row }">
                <DictTag :type="DICT_TYPE.TMS_VEHICLE_TYPE" :value="row.vehicleType" />
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="核载(吨)" prop="loadWeight" width="100" />
            <ElTableColumn align="center" label="核载(方)" prop="loadVolume" width="100" />
          </ElTable>
        </ElTabPane>
        <ElTabPane :label="`外协司机（${driverList.length}）`" name="driver">
          <ElTable :data="driverList" border>
            <ElTableColumn align="center" label="姓名" prop="name" min-width="120" />
            <ElTableColumn align="center" label="手机号" prop="mobile" width="140" />
            <ElTableColumn align="center" label="准驾车型" prop="licenseType" width="100" />
            <ElTableColumn align="center" label="状态" prop="status" width="100">
              <template #default="{ row }">
                <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
              </template>
            </ElTableColumn>
          </ElTable>
        </ElTabPane>
      </ElTabs>
    </div>
  </Dialog>
</template>
