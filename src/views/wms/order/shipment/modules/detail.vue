<!-- 出库单详情 -->
<script lang="ts" setup>
import type { WmsShipmentOrderRespVO } from '@/api/wms/order/shipment'
import type { WmsShipmentOrderDetailRespVO } from '@/api/wms/order/shipment/detail'

import { getShipmentOrder } from '@/api/wms/order/shipment'
import { formatYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { formatQuantity, formatSumPrice, formatSumQuantity, multiplyPrice } from '@/views/wms/utils'

defineOptions({ name: 'WmsShipmentOrderDetail' })

const message = useMessage()

interface DetailRow extends WmsShipmentOrderDetailRespVO {
  totalPrice?: number
}

const loading = ref(false)
const dialogVisible = ref(false)
const detailData = ref<Partial<WmsShipmentOrderRespVO>>({})
const detailRows = computed<DetailRow[]>(() =>
  (detailData.value.details || []).map((detail) => ({
    ...detail,
    totalPrice: detail.totalPrice ?? multiplyPrice(detail.quantity, detail.price)
  }))
)

/** 计算表格的合计行数据 */
function getSummaries({ columns, data }: { columns: any[]; data: DetailRow[] }) {
  return columns.map((column, index) => {
    if (index === 0) {
      return '合计'
    }
    if (column.property === 'quantity') {
      return formatSumQuantity(data, (detail) => detail.quantity)
    }
    if (column.property === 'totalPrice') {
      return formatSumPrice(data, (detail) => detail.totalPrice)
    }
    return ''
  })
}

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  loading.value = true
  try {
    const data = await getShipmentOrder(id)
    if (!data) {
      message.error('出库单不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } finally {
    loading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="出库单详情" width="1200px">
    <div v-loading="loading">
      <div class="mb-16px text-18px font-bold">单据信息</div>
      <ElDescriptions :column="2" border>
        <ElDescriptionsItem label="出库单号">{{ detailData.no }}</ElDescriptionsItem>
        <ElDescriptionsItem label="出库类型">
          <DictTag
            v-if="detailData.type !== undefined"
            :type="DICT_TYPE.WMS_SHIPMENT_ORDER_TYPE"
            :value="detailData.type"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="仓库">{{ detailData.warehouseName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="单据状态">
          <DictTag
            v-if="detailData.status !== undefined"
            :type="DICT_TYPE.WMS_ORDER_STATUS"
            :value="detailData.status"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="单据日期">
          {{ formatDate(detailData.orderTime, 'YYYY-MM-DD', '-') }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="客户">{{ detailData.merchantName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="业务单号">{{ detailData.bizOrderNo }}</ElDescriptionsItem>
        <ElDescriptionsItem label="总数量">
          {{ formatQuantity(detailData.totalQuantity) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="总金额">
          {{ formatYuan(detailData.totalPrice) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="创建时间">
          {{ formatDateTime(detailData.createTime, '-') }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="创建人">
          {{ detailData.creatorName || detailData.creator }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="更新时间">
          {{ formatDateTime(detailData.updateTime, '-') }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="更新人">
          {{ detailData.updaterName || detailData.updater }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :span="2" label="备注">{{ detailData.remark }}</ElDescriptionsItem>
      </ElDescriptions>

      <div class="mb-16px mt-24px text-18px font-bold">商品明细</div>
      <ElTable :data="detailRows" :summary-method="getSummaries" border show-summary>
        <ElTableColumn label="商品名称" min-width="180" prop="itemName">
          <template #default="scope">
            <div>{{ scope.row.itemName }}</div>
            <div v-if="scope.row.itemCode" class="text-12px text-gray-500">
              商品编号：{{ scope.row.itemCode }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="规格名称" min-width="180" prop="skuName">
          <template #default="scope">
            <div>{{ scope.row.skuName }}</div>
            <div v-if="scope.row.skuCode" class="text-12px text-gray-500">
              规格编号：{{ scope.row.skuCode }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="数量" prop="quantity" width="120">
          <template #default="scope">{{ formatQuantity(scope.row.quantity) }}</template>
        </ElTableColumn>
        <ElTableColumn align="center" label="单位" prop="unit" width="100" />
        <ElTableColumn align="right" label="单价" prop="price" width="140">
          <template #default="scope">
            {{ formatYuan(scope.row.price) }}
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="总价" prop="totalPrice" width="140">
          <template #default="scope">
            {{ formatYuan(scope.row.totalPrice) }}
          </template>
        </ElTableColumn>
      </ElTable>
    </div>
  </Dialog>
</template>
