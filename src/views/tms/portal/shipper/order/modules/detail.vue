<!-- 货主端托运订单详情弹窗 -->
<script lang="ts" setup>
import type { ShipperPortalOrderRespVO } from '@/api/tms/portal/shipper/order'

import { getOrder } from '@/api/tms/portal/shipper/order'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatCount, formatFenToYuan } from '@/utils/number'

defineOptions({ name: 'TmsShipperPortalOrderDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<ShipperPortalOrderRespVO>()

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  loading.value = true
  try {
    const data = await getOrder(id)
    if (!data) {
      message.error('订单不存在')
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

/** 供父组件打开托运订单详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="860px" title="托运订单详情">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ detailData.orderNo }}</span>
          <DictTag :type="DICT_TYPE.TMS_ORDER_STATUS" :value="detailData.status" />
          <span v-if="detailData.loadedCount" class="text-gray-500">
            已配载 {{ detailData.loadedCount }} 批，已签收 {{ detailData.signedCount }} 批
          </span>
        </div>
        <ElDescriptions :column="2" border>
          <ElDescriptionsItem label="货主">{{ detailData.customerName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="委托单号">{{ detailData.customerOrderNo }}</ElDescriptionsItem>
          <ElDescriptionsItem label="业务模式">
            <DictTag :type="DICT_TYPE.TMS_TRANSPORT_MODE" :value="detailData.transportMode ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="货物类型">
            <DictTag :type="DICT_TYPE.TMS_GOODS_TYPE" :value="detailData.goodsType ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="发货方">
            {{ `${detailData.senderName} ${detailData.senderContact || ''}` }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="发货电话">{{ detailData.senderMobile }}</ElDescriptionsItem>
          <ElDescriptionsItem label="发货地址" :span="2">
            {{ `${detailData.senderAreaName || ''} ${detailData.senderAddress}` }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="收货方">
            {{ `${detailData.receiverName} ${detailData.receiverContact || ''}` }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="收货电话">{{ detailData.receiverMobile }}</ElDescriptionsItem>
          <ElDescriptionsItem label="收货地址" :span="2">
            {{ `${detailData.receiverAreaName || ''} ${detailData.receiverAddress}` }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="要求提货时间">
            {{ formatDateTime(detailData.requirePickupTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="要求送达时间">
            {{ formatDateTime(detailData.requireDeliveryTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="声明货值(元)">
            {{ formatFenToYuan(detailData.declaredValue) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="下单时间">
            {{ formatDateTime(detailData.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注" :span="2">
            {{ detailData.customerRemark }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <div class="mb-8px mt-16px font-bold">货物明细</div>
        <ElTable :data="detailData.goods" border>
          <ElTableColumn align="center" label="货物名称" prop="goodsName" min-width="160" />
          <ElTableColumn align="center" label="规格型号" prop="goodsStandard" width="130" />
          <ElTableColumn align="center" label="包装" prop="packageType" width="100" />
          <ElTableColumn align="center" label="件数" prop="count" width="90" />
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
        </ElTable>
      </template>
    </div>
  </Dialog>
</template>
