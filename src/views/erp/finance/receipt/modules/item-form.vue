<script lang="ts" setup>
import type { FormInstance, FormItemRule } from 'element-plus'

import type { ErpSaleOutRespVO } from '@/api/erp/sale/out'
import type { ErpSaleReturnRespVO } from '@/api/erp/sale/return'

import { fenToYuan, formatFenToYuan, formatYuan, getSumValue, yuanToFen } from '@/utils'
import { ErpBizType } from '@/utils/constants'

import SaleOutReceiptEnableList from './sale-out-select.vue'
import SaleReturnRefundEnableList from './sale-return-select.vue'

const props = defineProps<{
  items: any[]
  customerId?: number
  disabled?: boolean
}>()

const message = useMessage()

const formLoading = ref(false)
const formData = ref<any[]>([])
const formRef = ref<FormInstance>()
const saleOutReceiptEnableListRef = ref<InstanceType<typeof SaleOutReceiptEnableList>>()
const saleReturnRefundEnableListRef = ref<InstanceType<typeof SaleReturnRefundEnableList>>()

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
    if (['totalPrice', 'receiptedPrice', 'receiptPrice'].includes(column.property)) {
      const sum = getSumValue(data.map((item) => Number(item[column.property])))
      sums[index] = formatYuan(sum)
    } else {
      sums[index] = ''
    }
  })
  return sums
}

/** 打开可收款的销售出库单列表 */
function handleOpenSaleOut() {
  if (!props.customerId) {
    message.error('请选择客户')
    return
  }
  saleOutReceiptEnableListRef.value!.open(props.customerId)
}

/** 判断单据是否已添加，业务类型和编号都相同才是同一单据 */
function hasItem(bizType: number, bizId: number) {
  return formData.value.some((item) => item.bizType === bizType && item.bizId === bizId)
}

/** 添加销售出库项 */
function handleAddSaleOut(rows: ErpSaleOutRespVO[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.SALE_OUT, row.id)) {
      message.warning(`销售出库单 ${row.no} 已添加`)
      return
    }
    const receiptPrice = (row as ErpSaleOutRespVO & { receiptPrice: number }).receiptPrice
    formData.value.push({
      bizId: row.id,
      bizType: ErpBizType.SALE_OUT,
      bizNo: row.no,
      totalPrice: row.totalPrice,
      receiptedPrice: receiptPrice,
      receiptPrice: fenToYuan(yuanToFen(row.totalPrice) - yuanToFen(receiptPrice))
    })
  })
}

/** 打开可退款的销售退货单列表 */
function handleOpenSaleReturn() {
  if (!props.customerId) {
    message.error('请选择客户')
    return
  }
  saleReturnRefundEnableListRef.value!.open(props.customerId)
}

/** 添加销售退货项 */
function handleAddSaleReturn(rows: ErpSaleReturnRespVO[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.SALE_RETURN, row.id)) {
      message.warning(`销售退货单 ${row.no} 已添加`)
      return
    }
    const refundPrice = (row as ErpSaleReturnRespVO & { refundPrice: number }).refundPrice
    formData.value.push({
      bizId: row.id,
      bizType: ErpBizType.SALE_RETURN,
      bizNo: row.no,
      totalPrice: -row.totalPrice,
      receiptedPrice: -refundPrice,
      receiptPrice: fenToYuan(yuanToFen(refundPrice) - yuanToFen(row.totalPrice))
    })
  })
}

/** 移除收款项 */
function handleRemove(index: number) {
  formData.value.splice(index, 1)
}

/**
 * 获取本次收款的校验规则
 *
 * 已保存收款项的已收金额是保存时的快照，只按应收金额限制，累计由后端校验
 */
function getReceiptPriceRules(row: any): FormItemRule[] {
  return [
    { required: true, message: '本次收款不能为空', trigger: 'blur' },
    {
      validator: (_rule, _value, callback) => {
        const receiptPrice = yuanToFen(row.receiptPrice)
        const limitPrice = yuanToFen(row.totalPrice) - (row.id ? 0 : yuanToFen(row.receiptedPrice))
        if (row.bizType === ErpBizType.SALE_RETURN) {
          if (receiptPrice > 0 || receiptPrice < limitPrice) {
            callback(new Error(`本次收款应在 ${formatFenToYuan(limitPrice)} 到 0 之间`))
            return
          }
        } else if (receiptPrice < 0 || receiptPrice > limitPrice) {
          callback(new Error(`本次收款应在 0 到 ${formatFenToYuan(limitPrice)} 之间`))
          return
        }
        callback()
      },
      trigger: 'blur'
    }
  ]
}

/** 校验收款项 */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

defineExpose({ validate })
</script>

<template>
  <el-form
    ref="formRef"
    :model="formData"
    v-loading="formLoading"
    label-width="0px"
    :inline-message="true"
    :disabled="disabled"
  >
    <el-table :data="formData" show-summary :summary-method="getSummaries" class="-mt-10px">
      <el-table-column label="序号" type="index" align="center" width="60" />
      <el-table-column label="销售单据编号" min-width="200">
        <template #default="{ row }">
          <el-form-item class="mb-0px!">
            <el-input disabled v-model="row.bizNo" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="应收金额" prop="totalPrice" fixed="right" min-width="100">
        <template #default="{ row }">
          <el-form-item class="mb-0px!">
            <el-input disabled v-model="row.totalPrice" :formatter="formatYuan" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="已收金额" prop="receiptedPrice" fixed="right" min-width="100">
        <template #default="{ row }">
          <el-form-item class="mb-0px!">
            <el-input disabled v-model="row.receiptedPrice" :formatter="formatYuan" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="本次收款" prop="receiptPrice" fixed="right" min-width="115">
        <template #default="{ row, $index }">
          <el-form-item
            :prop="`${$index}.receiptPrice`"
            :rules="getReceiptPriceRules(row)"
            class="mb-0px!"
          >
            <el-input-number
              v-model="row.receiptPrice"
              controls-position="right"
              :precision="2"
              class="!w-100%"
            />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="备注" min-width="150">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.remark`" class="mb-0px!">
            <el-input v-model="row.remark" placeholder="请输入备注" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column align="center" fixed="right" label="操作" width="60">
        <template #default="{ $index }">
          <el-button @click="handleRemove($index)" link>—</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-form>
  <el-row justify="center" class="mt-3" v-if="!disabled">
    <el-button @click="handleOpenSaleOut" round>+ 添加销售出库单</el-button>
    <el-button @click="handleOpenSaleReturn" round>+ 添加销售退货单</el-button>
  </el-row>

  <!-- 可收款的【销售出库单】列表 -->
  <SaleOutReceiptEnableList ref="saleOutReceiptEnableListRef" @success="handleAddSaleOut" />
  <!-- 可退款的【销售退货单】列表 -->
  <SaleReturnRefundEnableList ref="saleReturnRefundEnableListRef" @success="handleAddSaleReturn" />
</template>
