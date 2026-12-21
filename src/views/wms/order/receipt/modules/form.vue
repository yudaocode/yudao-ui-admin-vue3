<!-- 入库单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { WmsItemSkuRespVO } from '@/api/wms/md/item/sku'
import type { WmsReceiptOrderRespVO, WmsReceiptOrderSaveReqVO } from '@/api/wms/order/receipt'
import type { WmsReceiptOrderDetailRespVO } from '@/api/wms/order/receipt/detail'

import {
  cancelReceiptOrder,
  completeReceiptOrder,
  createReceiptOrder,
  getReceiptOrder,
  updateReceiptOrder
} from '@/api/wms/order/receipt'
import { DICT_TYPE, OrderStatusEnum, OrderUpdateStatusList } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ItemSkuSelect } from '@/views/wms/md/item/sku/components'
import { MerchantSelect } from '@/views/wms/md/merchant/components'
import { WarehouseSelect } from '@/views/wms/md/warehouse/components'
import {
  dividePrice,
  formatSumPrice,
  formatSumQuantity,
  multiplyPrice,
  PRICE_PRECISION,
  QUANTITY_PRECISION,
  generateOrderNo
} from '@/views/wms/utils'

type ReceiptOrderFormData = Omit<Partial<WmsReceiptOrderRespVO>, 'details'> & {
  details?: Partial<WmsReceiptOrderDetailRespVO>[]
}

defineOptions({ name: 'WmsReceiptOrderForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}入库单`)
const formLoading = ref(false)
const originalFormData = ref('') // 表单原始数据快照，完成入库前用来判断是否需要先保存
const formData = ref<ReceiptOrderFormData>({
  id: undefined,
  no: undefined,
  type: undefined,
  orderTime: undefined,
  status: OrderStatusEnum.PREPARE,
  bizOrderNo: undefined,
  merchantId: undefined,
  warehouseId: undefined,
  remark: undefined,
  details: []
})
const formRules = reactive<FormRules>({
  no: [{ required: true, message: '入库单号不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '入库类型不能为空', trigger: 'change' }],
  orderTime: [{ required: true, message: '单据日期不能为空', trigger: 'change' }],
  warehouseId: [{ required: true, message: '仓库不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const skuSelectRef = ref<InstanceType<typeof ItemSkuSelect>>()

const isPrepareOrder = computed(
  () =>
    !formData.value.id ||
    (formData.value.status !== undefined && OrderUpdateStatusList.includes(formData.value.status))
)
const isSavedPrepareOrder = computed(
  () =>
    !!formData.value.id &&
    formData.value.status !== undefined &&
    OrderUpdateStatusList.includes(formData.value.status)
)

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const order = await getReceiptOrder(id)
      if (!order) {
        message.error('入库单不存在')
        dialogVisible.value = false
        return
      }
      formData.value = {
        ...order,
        details: normalizeDetails(order.details || [])
      }
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  originalFormData.value = JSON.stringify(buildSubmitData())
}

/** 构建入库明细 */
function buildDetail(sku: WmsItemSkuRespVO): Partial<WmsReceiptOrderDetailRespVO> {
  return {
    id: undefined,
    itemId: sku.itemId,
    itemCode: sku.itemCode,
    itemName: sku.itemName,
    unit: sku.unit,
    skuId: sku.id,
    skuCode: sku.code,
    skuName: sku.name,
    quantity: undefined,
    price: undefined,
    totalPrice: undefined
  }
}

/** 补全明细的金额 */
function normalizeDetails(details: WmsReceiptOrderDetailRespVO[]) {
  return details.map((detail) => ({
    ...detail,
    totalPrice: detail.totalPrice ?? multiplyPrice(detail.quantity, detail.price)
  }))
}

/** 添加入库单明细 */
function handleAddDetail() {
  skuSelectRef.value?.open(getSelectedSkuIds())
}

/** 选择商品 SKU */
function handleSelectSku(skus: WmsItemSkuRespVO[]) {
  if (!skus.length) {
    return
  }
  formData.value.details = formData.value.details || []
  const selectedSkuIds = new Set(getSelectedSkuIds())
  skus.forEach((sku) => {
    if (!sku.id || selectedSkuIds.has(sku.id)) {
      return
    }
    formData.value.details!.push(buildDetail(sku))
    selectedSkuIds.add(sku.id)
  })
}

/** 获得已选 SKU 编号 */
function getSelectedSkuIds() {
  return (formData.value.details || [])
    .map((detail) => detail.skuId)
    .filter((id): id is number => !!id)
}

/** 移除入库单明细 */
function handleRemoveDetail(index: number) {
  formData.value.details?.splice(index, 1)
}

/** 明细数量变化 */
function handleDetailQuantityChange(detail: Partial<WmsReceiptOrderDetailRespVO>) {
  if (detail.price !== undefined && detail.price !== null) {
    detail.totalPrice = multiplyPrice(detail.quantity, detail.price)
    return
  }
  detail.price = dividePrice(detail.totalPrice, detail.quantity)
}

/** 明细单价变化 */
function handleDetailPriceChange(detail: Partial<WmsReceiptOrderDetailRespVO>) {
  detail.totalPrice = multiplyPrice(detail.quantity, detail.price)
}

/** 明细金额变化 */
function handleDetailTotalPriceChange(detail: Partial<WmsReceiptOrderDetailRespVO>) {
  detail.price = dividePrice(detail.totalPrice, detail.quantity)
}

/** 计算表格的合计行数据 */
function getDetailSummaries({
  columns,
  data
}: {
  columns: any[]
  data: WmsReceiptOrderDetailRespVO[]
}) {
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

/** 校验明细 */
function validateDetails(required: boolean) {
  if (!formData.value.details?.length) {
    if (required) {
      message.error('至少包含一条入库明细')
      return false
    }
    return true
  }
  for (let i = 0; i < formData.value.details.length; i++) {
    const detail = formData.value.details[i]
    if (!detail.skuId) {
      message.error(`第 ${i + 1} 行明细请选择商品规格`)
      return false
    }
    if (!detail.quantity || detail.quantity <= 0) {
      message.error(`第 ${i + 1} 行明细入库数量必须大于 0`)
      return false
    }
  }
  return true
}

/** 构建提交数据 */
function buildSubmitData() {
  const {
    totalQuantity: _totalQuantity,
    totalPrice: _totalPrice,
    details,
    ...order
  } = formData.value
  return {
    ...order,
    details: details || []
  } as WmsReceiptOrderSaveReqVO
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!validateDetails(false)) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = buildSubmitData()
    if (formData.value.id) {
      await updateReceiptOrder(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createReceiptOrder(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成入库：表单修改过则先保存，再完成 */
async function handleComplete() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!validateDetails(true)) {
    return
  }
  try {
    await message.confirm('确认完成入库？完成后将更新库存。')
    formLoading.value = true
    const data = buildSubmitData()
    if (JSON.stringify(data) !== originalFormData.value) {
      await updateReceiptOrder(data)
    }
    await completeReceiptOrder(formData.value.id!)
    message.success('入库成功')
    dialogVisible.value = false
    emit('success')
  } catch {
  } finally {
    formLoading.value = false
  }
}

/** 作废入库单 */
async function handleCancel() {
  try {
    await message.confirm('确认作废该入库单？作废后不可恢复。')
    formLoading.value = true
    await cancelReceiptOrder(formData.value.id!)
    message.success('作废成功')
    dialogVisible.value = false
    emit('success')
  } catch {
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    no: generateOrderNo('RK'),
    type: undefined,
    orderTime: undefined,
    status: OrderStatusEnum.PREPARE,
    bizOrderNo: undefined,
    merchantId: undefined,
    warehouseId: undefined,
    remark: undefined,
    details: []
  }
  originalFormData.value = ''
  nextTick(() => formRef.value?.clearValidate())
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="1280px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="92px"
    >
      <el-row :gutter="20">
        <el-col :span="8">
          <el-form-item label="入库单号" prop="no">
            <el-input v-model="formData.no" maxlength="64" placeholder="请输入入库单号" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="入库类型" prop="type">
            <el-select v-model="formData.type" class="w-1/1" placeholder="请选择入库类型">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.WMS_RECEIPT_ORDER_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="仓库" prop="warehouseId">
            <WarehouseSelect v-model="formData.warehouseId" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="单据日期" prop="orderTime">
            <el-date-picker
              v-model="formData.orderTime"
              class="!w-1/1"
              placeholder="请选择单据日期"
              type="date"
              value-format="x"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="供应商" prop="merchantId">
            <MerchantSelect v-model="formData.merchantId" placeholder="请选择供应商" supplier />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="业务单号" prop="bizOrderNo">
            <el-input v-model="formData.bizOrderNo" maxlength="64" placeholder="请输入业务单号" />
          </el-form-item>
        </el-col>
        <el-col :span="16">
          <el-form-item label="备注" prop="remark">
            <el-input
              v-model="formData.remark"
              maxlength="255"
              placeholder="请输入备注"
              :rows="3"
              type="textarea"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <div class="mb-12px flex items-center justify-between">
        <span class="text-14px font-bold">入库明细</span>
        <el-tooltip content="请先选择仓库" :disabled="!!formData.warehouseId" placement="top">
          <span>
            <el-button
              :disabled="!formData.warehouseId"
              plain
              type="primary"
              @click="handleAddDetail"
            >
              <Icon class="mr-5px" icon="ep:plus" />
              添加商品
            </el-button>
          </span>
        </el-tooltip>
      </div>
      <el-table
        :data="formData.details"
        :summary-method="getDetailSummaries"
        border
        empty-text="暂无商品明细"
        show-summary
      >
        <el-table-column label="商品信息" min-width="220">
          <template #default="scope">
            <div>{{ scope.row.itemName }}</div>
            <div v-if="scope.row.itemCode" class="text-12px text-gray-500">
              商品编号：{{ scope.row.itemCode }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="规格信息" min-width="220">
          <template #default="scope">
            <div>{{ scope.row.skuName }}</div>
            <div v-if="scope.row.skuCode" class="text-12px text-gray-500">
              规格编号：{{ scope.row.skuCode }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="入库数量" prop="quantity" width="160">
          <template #default="scope">
            <el-input-number
              v-model="scope.row.quantity"
              :controls="false"
              :min="0"
              :precision="QUANTITY_PRECISION"
              class="!w-1/1"
              placeholder="数量"
              @change="handleDetailQuantityChange(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="单价(元)" prop="price" width="160">
          <template #default="scope">
            <el-input-number
              v-model="scope.row.price"
              :controls="false"
              :min="0"
              :precision="PRICE_PRECISION"
              class="!w-1/1"
              placeholder="单价"
              @change="handleDetailPriceChange(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="金额(元)" prop="totalPrice" width="160">
          <template #default="scope">
            <el-input-number
              v-model="scope.row.totalPrice"
              :controls="false"
              :min="0"
              :precision="PRICE_PRECISION"
              class="!w-1/1"
              placeholder="金额"
              @change="handleDetailTotalPriceChange(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column align="center" label="操作" width="80">
          <template #default="scope">
            <el-button link type="danger" @click="handleRemoveDetail(scope.$index)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <ItemSkuSelect ref="skuSelectRef" @change="handleSelectSku" />
    </el-form>
    <template #footer>
      <div class="flex items-center justify-between">
        <div>
          <el-button
            v-if="isSavedPrepareOrder"
            v-hasPermi="['wms:receipt-order:complete']"
            :disabled="formLoading"
            type="success"
            @click="handleComplete"
          >
            完成入库
          </el-button>
          <el-button
            v-if="isSavedPrepareOrder"
            v-hasPermi="['wms:receipt-order:cancel']"
            :disabled="formLoading"
            type="danger"
            @click="handleCancel"
          >
            作废
          </el-button>
        </div>
        <div>
          <el-button
            v-if="isPrepareOrder"
            :disabled="formLoading"
            type="primary"
            @click="submitForm"
          >
            保存
          </el-button>
          <el-button @click="dialogVisible = false">取 消</el-button>
        </div>
      </div>
    </template>
  </Dialog>
</template>
