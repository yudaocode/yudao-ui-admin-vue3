<!-- TMS 运输订单详情弹窗：只读 -->
<script lang="ts" setup>
import type { TmsOrderDetailRespVO } from '@/api/tms/order'

import { getOrder } from '@/api/tms/order'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatCount, formatFenToYuan, formatRatioAsPercent } from '@/utils/number'
import { formatMeasure } from '@/views/tms/utils'

defineOptions({ name: 'TmsOrderDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref('basic')
const detailData = ref<TmsOrderDetailRespVO>()
const profitRate = computed(() => {
  const profit = detailData.value?.profit
  return profit ? formatRatioAsPercent(profit.profit, profit.receivableAmount) : ''
})

/** 打开弹窗 */
async function open(id: number, tab = 'basic') {
  dialogVisible.value = true
  activeTab.value = tab
  detailData.value = undefined
  loading.value = true
  try {
    const data = await getOrder(id)
    if (!data) {
      message.error('运输订单不存在')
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

/** 供父组件打开运输订单详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="80%" title="运输订单详情">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ detailData.no }}</span>
          <DictTag :type="DICT_TYPE.TMS_ORDER_STATUS" :value="detailData.status" />
          <DictTag :type="DICT_TYPE.TMS_SETTLEMENT_STATUS" :value="detailData.settlementStatus" />
          <span class="text-gray-500">
            {{ detailData.customerName }} · 已派
            {{ formatMeasure(detailData.dispatchedMeasure, detailData.measureType) }} / 计划
            {{ formatMeasure(detailData.plannedMeasure, detailData.measureType) }}
          </span>
        </div>
        <ElTabs v-model="activeTab">
          <ElTabPane label="基础信息与货物明细" name="basic">
            <ElDescriptions :column="3" border>
              <ElDescriptionsItem label="业务模式">
                <DictTag :type="DICT_TYPE.TMS_TRANSPORT_MODE" :value="detailData.transportMode" />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="来源">
                <DictTag :type="DICT_TYPE.TMS_ORDER_SOURCE_TYPE" :value="detailData.sourceType" />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="外部单号">{{ detailData.sourceNo }}</ElDescriptionsItem>
              <ElDescriptionsItem label="货物类型">
                <DictTag :type="DICT_TYPE.TMS_GOODS_TYPE" :value="detailData.goodsType ?? ''" />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="车型要求">
                <DictTag
                  :type="DICT_TYPE.TMS_VEHICLE_TYPE"
                  :value="detailData.requireVehicleType ?? ''"
                />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="主计量维度">
                <DictTag :type="DICT_TYPE.TMS_MEASURE_TYPE" :value="detailData.measureType" />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="要求提货时间">
                {{ formatDateTime(detailData.requirePickupTime) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="要求送达时间">
                {{ formatDateTime(detailData.requireDeliveryTime) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="创建时间">
                {{ formatDateTime(detailData.createTime) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="计划应收(元)">
                {{ formatFenToYuan(detailData.receivableAmount) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="结算方式">
                <DictTag
                  :type="DICT_TYPE.TMS_SETTLEMENT_METHOD"
                  :value="detailData.settlementMethod"
                />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="价格协议">
                {{ detailData.priceAgreementNo || '人工议价' }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="发货方" :span="3">
                {{ detailData.senderName }} {{ detailData.senderContact }}
                {{ detailData.senderMobile }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="发货地址" :span="3">
                {{ `${detailData.senderAreaName || ''} ${detailData.senderAddress}` }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="收货方" :span="3">
                {{ detailData.receiverName }} {{ detailData.receiverContact }}
                {{ detailData.receiverMobile }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="收货地址" :span="3">
                {{ `${detailData.receiverAreaName || ''} ${detailData.receiverAddress}` }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="货主可见备注" :span="3">
                {{ detailData.customerRemark }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="内部备注" :span="3">
                {{ detailData.remark }}
              </ElDescriptionsItem>
              <ElDescriptionsItem v-if="detailData.cancelReason" :span="3" label="取消或结清原因">
                {{ detailData.cancelReason }}
              </ElDescriptionsItem>
            </ElDescriptions>
            <ElDivider content-position="left">货物明细</ElDivider>
            <ElTable :data="detailData.items" border>
              <ElTableColumn align="center" label="货物名称" prop="goodsName" min-width="150" />
              <ElTableColumn align="center" label="规格型号" prop="goodsStandard" min-width="120" />
              <ElTableColumn align="center" label="包装" prop="packageType" width="90" />
              <ElTableColumn align="center" label="件数" prop="count" width="80" />
              <ElTableColumn align="right" label="重量(吨)" prop="weight" width="110">
                <template #default="{ row }">
                  {{ formatCount(row.weight) }}
                </template>
              </ElTableColumn>
              <ElTableColumn align="right" label="体积(方)" prop="volume" width="110">
                <template #default="{ row }">
                  {{ formatCount(row.volume) }}
                </template>
              </ElTableColumn>
              <ElTableColumn align="right" label="货值(元)" prop="amount" width="120">
                <template #default="{ row }">
                  {{ formatFenToYuan(row.amount) }}
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="物料编码" prop="goodsCode" width="130" />
            </ElTable>
          </ElTabPane>
          <ElTabPane label="关联派车、异常与毛利" name="trip">
            <template v-if="detailData.profitVisible && detailData.profit">
              <ElDivider content-position="left">单票毛利</ElDivider>
              <ElRow :gutter="16" class="mb-8px text-center">
                <ElCol :span="6">
                  <ElStatistic
                    :value="formatFenToYuan(detailData.profit.receivableAmount)"
                    title="订单应收(元)"
                  />
                </ElCol>
                <ElCol :span="6">
                  <ElStatistic
                    :value="formatFenToYuan(detailData.profit.directCost)"
                    title="直属应付(元)"
                  />
                </ElCol>
                <ElCol :span="6">
                  <ElStatistic
                    :value="formatFenToYuan(detailData.profit.allocatedCost)"
                    title="车次分摊成本(元)"
                  />
                </ElCol>
                <ElCol :span="6">
                  <ElStatistic
                    :value="formatFenToYuan(detailData.profit.profit)"
                    :value-style="{
                      color:
                        detailData.profit.profit < 0
                          ? 'var(--el-color-danger)'
                          : 'var(--el-color-success)'
                    }"
                    title="单票毛利(元)"
                  />
                  <div
                    v-if="detailData.profit.receivableAmount > 0"
                    class="text-12px text-gray-500"
                  >
                    毛利率 {{ profitRate }}%
                  </div>
                </ElCol>
              </ElRow>
            </template>
            <ElDivider content-position="left">关联派车单</ElDivider>
            <ElTable :data="detailData.trips" border>
              <ElTableColumn align="center" label="派车单号" prop="no" width="170" />
              <ElTableColumn align="center" label="状态" prop="status" width="90">
                <template #default="{ row }">
                  <DictTag :type="DICT_TYPE.TMS_TRIP_STATUS" :value="row.status" />
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="承运商" prop="carrierName" min-width="140" />
              <ElTableColumn align="center" label="车牌" prop="vehicleNo" width="110" />
              <ElTableColumn align="center" label="司机" prop="driverName" width="90" />
              <ElTableColumn align="right" label="本车实装量" width="130">
                <template #default="{ row }">
                  {{ formatMeasure(row.loadedMeasure, detailData.measureType) }}
                </template>
              </ElTableColumn>
              <ElTableColumn
                v-if="detailData.profitVisible"
                align="right"
                label="分摊成本(元)"
                width="120"
              >
                <template #default="{ row }">
                  {{ formatFenToYuan(row.allocatedCost) }}
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="计划发车时间" prop="planDepartTime" width="170">
                <template #default="{ row }">
                  {{ formatDateTime(row.planDepartTime) }}
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="回单状态" width="110">
                <template #default="{ row }">
                  <DictTag :type="DICT_TYPE.TMS_RECEIPT_STATUS" :value="row.receiptStatus" />
                </template>
              </ElTableColumn>
            </ElTable>
            <ElDivider content-position="left">关联异常</ElDivider>
            <ElTable :data="detailData.exceptions" border>
              <ElTableColumn align="center" label="异常单号" prop="no" width="170" />
              <ElTableColumn align="center" label="类型" prop="type" width="90">
                <template #default="{ row }">
                  <DictTag :type="DICT_TYPE.TMS_EXCEPTION_TYPE" :value="row.type" />
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="状态" prop="status" width="90">
                <template #default="{ row }">
                  <DictTag :type="DICT_TYPE.TMS_EXCEPTION_STATUS" :value="row.status" />
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="发生时间" prop="occurTime" width="170">
                <template #default="{ row }">
                  {{ formatDateTime(row.occurTime) }}
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="责任方" width="110">
                <template #default="{ row }">
                  <DictTag
                    v-if="row.liableType"
                    :type="DICT_TYPE.TMS_EXCEPTION_LIABLE_TYPE"
                    :value="row.liableType"
                  />
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="异常描述" prop="description" min-width="200" />
            </ElTable>
            <div class="mt-8px text-12px text-gray-500">
              体积重量合计：{{ formatCount(detailData.plannedCount, 0) }} 件 /
              {{ formatCount(detailData.plannedWeight) }} 吨 /
              {{ formatCount(detailData.plannedVolume) }} 方（原计划快照）
            </div>
          </ElTabPane>
        </ElTabs>
      </template>
    </div>
  </Dialog>
</template>
