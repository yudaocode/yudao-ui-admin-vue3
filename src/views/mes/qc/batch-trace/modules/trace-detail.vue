<!-- 批次追溯详情 -->
<script lang="ts" setup>
import type { MesWmBatchRespVO } from '@/api/mes/wm/batch'

import BatchTraceDetailList from './trace-list.vue'

defineOptions({ name: 'BatchTraceDetail' })

const dialogVisible = ref(false)
const detailData = ref<Partial<MesWmBatchRespVO>>({})

/** 打开弹窗 */
async function open(data: MesWmBatchRespVO) {
  dialogVisible.value = true
  detailData.value = data
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="批次追溯" width="960">
    <ElDescriptions :column="3" border>
      <ElDescriptionsItem label="批次编号">
        {{ detailData.code }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="物资编码">
        {{ detailData.itemCode }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="物资名称">
        {{ detailData.itemName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="规格型号" :span="3">
        {{ detailData.itemSpecification }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="采购订单编号">
        {{ detailData.purchaseOrderCode }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="供应商编码">
        {{ detailData.vendorCode }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="供应商名称">
        {{ detailData.vendorName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="销售订单编号">
        {{ detailData.salesOrderCode }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="客户编码">
        {{ detailData.clientCode }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="客户名称">
        {{ detailData.clientName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="生产批号">
        {{ detailData.lotNumber }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="生产工单">
        {{ detailData.workOrderCode }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="工作站编码">
        {{ detailData.workstationCode }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <ElTabs type="border-card" class="mt-10px">
      <ElTabPane label="向前追溯">
        <BatchTraceDetailList
          :batchId="detailData.id"
          :batchCode="detailData.code"
          direction="forward"
        />
      </ElTabPane>
      <ElTabPane label="向后追溯">
        <BatchTraceDetailList
          :batchId="detailData.id"
          :batchCode="detailData.code"
          direction="backward"
        />
      </ElTabPane>
    </ElTabs>
  </Dialog>
</template>
