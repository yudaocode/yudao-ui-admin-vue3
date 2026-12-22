<!-- 批次详情页 -->
<script lang="ts" setup>
import type { MesWmBatchRespVO } from '@/api/mes/wm/batch'

import { getBatch } from '@/api/mes/wm/batch'
import { formatDate } from '@/utils/date'

defineOptions({ name: 'WmBatchDetail' })

const dialogVisible = ref(false)
const formLoading = ref(false)
const detailData = ref<Partial<MesWmBatchRespVO>>({})

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  formLoading.value = true
  try {
    detailData.value = await getBatch(id)
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="批次详情" v-model="dialogVisible" width="980px">
    <ElForm :model="detailData" label-width="120px" v-loading="formLoading" disabled>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="批次编号">
            <ElInput v-model="detailData.code" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="物料编码">
            <ElInput v-model="detailData.itemCode" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="物料名称">
            <ElInput v-model="detailData.itemName" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="规格型号">
            <ElInput v-model="detailData.itemSpecification" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="单位">
            <ElInput v-model="detailData.unitName" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="生产批号">
            <ElInput v-model="detailData.lotNumber" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="生产日期">
            <ElInput
              :model-value="
                detailData.produceDate ? formatDate(detailData.produceDate, 'YYYY-MM-DD') : ''
              "
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="有效期">
            <ElInput
              :model-value="
                detailData.expireDate ? formatDate(detailData.expireDate, 'YYYY-MM-DD') : ''
              "
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="入库日期">
            <ElInput
              :model-value="
                detailData.receiptDate ? formatDate(detailData.receiptDate, 'YYYY-MM-DD') : ''
              "
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="供应商">
            <ElInput v-model="detailData.vendorName" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="客户">
            <ElInput v-model="detailData.clientName" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="工作站">
            <ElInput v-model="detailData.workstationCode" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="采购订单编号">
            <ElInput v-model="detailData.purchaseOrderCode" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="销售订单编号">
            <ElInput v-model="detailData.salesOrderCode" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="生产工单">
            <ElInput v-model="detailData.workOrderCode" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注">
            <ElInput v-model="detailData.remark" type="textarea" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
