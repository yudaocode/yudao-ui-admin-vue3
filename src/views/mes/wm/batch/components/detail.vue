<!-- 批次详情页 -->
<script lang="ts" setup>
import type { MesWmBatchRespVO } from '@/api/mes/wm/batch'

import { getBatch } from '@/api/mes/wm/batch'
import { formatDate } from '@/utils/date'

defineOptions({ name: 'WmBatchDetail' })

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<MesWmBatchRespVO>>({})

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  formLoading.value = true
  try {
    formData.value = await getBatch(id)
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="批次详情" v-model="dialogVisible" width="980px">
    <ElForm :model="formData" label-width="120px" v-loading="formLoading" disabled>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="批次编号">
            <ElInput v-model="formData.code" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="物料编码">
            <ElInput v-model="formData.itemCode" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="物料名称">
            <ElInput v-model="formData.itemName" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="规格型号">
            <ElInput v-model="formData.itemSpecification" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="单位">
            <ElInput v-model="formData.unitName" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="生产批号">
            <ElInput v-model="formData.lotNumber" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="生产日期">
            <ElInput
              :model-value="
                formData.produceDate ? formatDate(formData.produceDate, 'YYYY-MM-DD') : ''
              "
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="有效期">
            <ElInput
              :model-value="
                formData.expireDate ? formatDate(formData.expireDate, 'YYYY-MM-DD') : ''
              "
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="入库日期">
            <ElInput
              :model-value="
                formData.receiptDate ? formatDate(formData.receiptDate, 'YYYY-MM-DD') : ''
              "
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="供应商">
            <ElInput v-model="formData.vendorName" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="客户">
            <ElInput v-model="formData.clientName" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="工作站">
            <ElInput v-model="formData.workstationCode" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="采购订单编号">
            <ElInput v-model="formData.purchaseOrderCode" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="销售订单编号">
            <ElInput v-model="formData.salesOrderCode" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="生产工单">
            <ElInput v-model="formData.workOrderCode" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注">
            <ElInput v-model="formData.remark" type="textarea" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
