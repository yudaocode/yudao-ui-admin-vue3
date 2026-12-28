<script lang="ts" setup>
import type { FormInstance, FormItemRule } from 'element-plus'

import type { ErpPurchaseInRespVO } from '@/api/erp/purchase/in'
import type { ErpPurchaseReturnRespVO } from '@/api/erp/purchase/return'

import { fenToYuan, formatFenToYuan, formatYuan, getSumValue, yuanToFen } from '@/utils'
import { ErpBizType } from '@/utils/constants'

import PurchaseInPaymentEnableList from './purchase-in-select.vue'
import PurchaseReturnRefundEnableList from './purchase-return-select.vue'

const props = defineProps<{
  items: any[]
  supplierId?: number
  disabled?: boolean
}>()

const message = useMessage()

const formLoading = ref(false)
const formData = ref<any[]>([])
const formRef = ref<FormInstance>()
const purchaseInPaymentEnableListRef = ref<InstanceType<typeof PurchaseInPaymentEnableList>>()
const purchaseReturnRefundEnableListRef = ref<InstanceType<typeof PurchaseReturnRefundEnableList>>()

watch(
  () => props.items,
  async (val) => {
    formData.value = val
  },
  { immediate: true }
)

/** 合计 */
function getSummaries(param: SummaryMethodProps) {
  const { columns, data } = param
  const sums: string[] = []
  columns.forEach((column, index: number) => {
    if (index === 0) {
      sums[index] = '合计'
      return
    }
    if (['totalPrice', 'paidPrice', 'paymentPrice'].includes(column.property)) {
      const sum = getSumValue(data.map((item) => Number(item[column.property])))
      sums[index] = formatYuan(sum)
    } else {
      sums[index] = ''
    }
  })
  return sums
}

/** 打开可付款的采购入库单列表 */
function handleOpenPurchaseIn() {
  if (!props.supplierId) {
    message.error('请选择供应商')
    return
  }
  purchaseInPaymentEnableListRef.value!.open(props.supplierId)
}

/** 判断单据是否已添加，业务类型和编号都相同才是同一单据 */
function hasItem(bizType: number, bizId: number) {
  return formData.value.some((item) => item.bizType === bizType && item.bizId === bizId)
}

/** 添加采购入库项 */
function handleAddPurchaseIn(rows: ErpPurchaseInRespVO[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.PURCHASE_IN, row.id)) {
      message.warning(`采购入库单 ${row.no} 已添加`)
      return
    }
    const paymentPrice = (row as ErpPurchaseInRespVO & { paymentPrice: number }).paymentPrice
    formData.value.push({
      bizId: row.id,
      bizType: ErpBizType.PURCHASE_IN,
      bizNo: row.no,
      totalPrice: row.totalPrice,
      paidPrice: paymentPrice,
      paymentPrice: fenToYuan(yuanToFen(row.totalPrice) - yuanToFen(paymentPrice))
    })
  })
}

/** 打开可退款的采购退货单列表 */
function handleOpenPurchaseReturn() {
  if (!props.supplierId) {
    message.error('请选择供应商')
    return
  }
  purchaseReturnRefundEnableListRef.value!.open(props.supplierId)
}

/** 添加采购退货项 */
function handleAddPurchaseReturn(rows: ErpPurchaseReturnRespVO[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.PURCHASE_RETURN, row.id)) {
      message.warning(`采购退货单 ${row.no} 已添加`)
      return
    }
    const refundPrice = (row as ErpPurchaseReturnRespVO & { refundPrice: number }).refundPrice
    formData.value.push({
      bizId: row.id,
      bizType: ErpBizType.PURCHASE_RETURN,
      bizNo: row.no,
      totalPrice: -row.totalPrice,
      paidPrice: -refundPrice,
      paymentPrice: fenToYuan(yuanToFen(refundPrice) - yuanToFen(row.totalPrice))
    })
  })
}

/** 移除付款项 */
function handleRemove(index: number) {
  formData.value.splice(index, 1)
}

/**
 * 获取本次付款的校验规则
 *
 * 已保存付款项的已付金额是保存时的快照，只按应付金额限制，累计由后端校验
 */
function getPaymentPriceRules(row: any): FormItemRule[] {
  return [
    { required: true, message: '本次付款不能为空', trigger: 'blur' },
    {
      validator: (_rule, _value, callback) => {
        const paymentPrice = yuanToFen(row.paymentPrice)
        const limitPrice = yuanToFen(row.totalPrice) - (row.id ? 0 : yuanToFen(row.paidPrice))
        if (row.bizType === ErpBizType.PURCHASE_RETURN) {
          if (paymentPrice > 0 || paymentPrice < limitPrice) {
            callback(new Error(`本次付款应在 ${formatFenToYuan(limitPrice)} 到 0 之间`))
            return
          }
        } else if (paymentPrice < 0 || paymentPrice > limitPrice) {
          callback(new Error(`本次付款应在 0 到 ${formatFenToYuan(limitPrice)} 之间`))
          return
        }
        callback()
      },
      trigger: 'blur'
    }
  ]
}

/** 校验付款项 */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

defineExpose({ validate })
</script>

<template>
  <ElForm
    ref="formRef"
    :model="formData"
    v-loading="formLoading"
    label-width="0px"
    :inline-message="true"
    :disabled="disabled"
  >
    <ElTable :data="formData" show-summary :summary-method="getSummaries" class="-mt-10px">
      <ElTableColumn label="序号" type="index" align="center" width="60" />
      <ElTableColumn label="采购单据编号" min-width="200">
        <template #default="{ row }">
          <ElFormItem class="mb-0px!">
            <ElInput disabled v-model="row.bizNo" />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="应付金额" prop="totalPrice" fixed="right" min-width="100">
        <template #default="{ row }">
          <ElFormItem class="mb-0px!">
            <ElInput disabled v-model="row.totalPrice" :formatter="formatYuan" />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="已付金额" prop="paidPrice" fixed="right" min-width="100">
        <template #default="{ row }">
          <ElFormItem class="mb-0px!">
            <ElInput disabled v-model="row.paidPrice" :formatter="formatYuan" />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="本次付款" prop="paymentPrice" fixed="right" min-width="115">
        <template #default="{ row, $index }">
          <ElFormItem
            :prop="`${$index}.paymentPrice`"
            :rules="getPaymentPriceRules(row)"
            class="mb-0px!"
          >
            <ElInputNumber
              v-model="row.paymentPrice"
              controls-position="right"
              :precision="2"
              class="!w-100%"
            />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" min-width="150">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.remark`" class="mb-0px!">
            <ElInput v-model="row.remark" placeholder="请输入备注" />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="60">
        <template #default="{ $index }">
          <ElButton @click="handleRemove($index)" link>—</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ElForm>
  <ElRow justify="center" class="mt-3" v-if="!disabled">
    <ElButton @click="handleOpenPurchaseIn" round>+ 添加采购入库单</ElButton>
    <ElButton @click="handleOpenPurchaseReturn" round>+ 添加采购退货单</ElButton>
  </ElRow>

  <!-- 可付款的【采购入库单】列表 -->
  <PurchaseInPaymentEnableList
    ref="purchaseInPaymentEnableListRef"
    @success="handleAddPurchaseIn"
  />
  <!-- 可退款的【采购退货单】列表 -->
  <PurchaseReturnRefundEnableList
    ref="purchaseReturnRefundEnableListRef"
    @success="handleAddPurchaseReturn"
  />
</template>
