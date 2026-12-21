<!-- 出库单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { WmsShipmentOrderRespVO, WmsShipmentOrderSaveReqVO } from '@/api/wms/order/shipment'
import type { WmsShipmentOrderDetailRespVO } from '@/api/wms/order/shipment/detail'
import type { InventorySelectRow } from '@/views/wms/inventory/components'

import {
  cancelShipmentOrder,
  completeShipmentOrder,
  createShipmentOrder,
  getShipmentOrder,
  updateShipmentOrder
} from '@/api/wms/order/shipment'
import { DICT_TYPE, OrderStatusEnum, OrderUpdateStatusList } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { InventorySelect } from '@/views/wms/inventory/components'
import { MerchantSelect } from '@/views/wms/md/merchant/components'
import { WarehouseSelect } from '@/views/wms/md/warehouse/components'
import {
  dividePrice,
  formatQuantity,
  formatSumPrice,
  formatSumQuantity,
  multiplyPrice,
  PRICE_PRECISION,
  QUANTITY_PRECISION,
  generateOrderNo
} from '@/views/wms/utils'

type ShipmentOrderFormDetail = Partial<WmsShipmentOrderDetailRespVO> & {
  availableQuantity?: number
}
type ShipmentOrderFormData = Omit<Partial<WmsShipmentOrderRespVO>, 'details'> & {
  details?: ShipmentOrderFormDetail[]
}

defineOptions({ name: 'WmsShipmentOrderForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}出库单`)
const formLoading = ref(false)
const originalFormData = ref('') // 表单原始数据快照，完成出库前用来判断是否需要先保存
const formData = ref<ShipmentOrderFormData>({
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
  no: [{ required: true, message: '出库单号不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '出库类型不能为空', trigger: 'change' }],
  orderTime: [{ required: true, message: '单据日期不能为空', trigger: 'change' }],
  warehouseId: [{ required: true, message: '仓库不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const inventorySelectRef = ref<InstanceType<typeof InventorySelect>>()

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
      const order = await getShipmentOrder(id)
      if (!order) {
        message.error('出库单不存在')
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

/** 构建出库明细 */
function buildDetail(inventory: InventorySelectRow): ShipmentOrderFormDetail {
  return {
    id: undefined,
    itemId: inventory.itemId,
    itemCode: inventory.itemCode,
    itemName: inventory.itemName,
    unit: inventory.unit,
    skuId: inventory.skuId,
    skuCode: inventory.skuCode,
    skuName: inventory.skuName,
    warehouseId: inventory.warehouseId,
    warehouseName: inventory.warehouseName,
    quantity: undefined,
    availableQuantity: inventory.availableQuantity,
    price: undefined,
    totalPrice: undefined
  }
}

/** 补全明细的金额 */
function normalizeDetails(details: WmsShipmentOrderDetailRespVO[]) {
  return details.map((detail) => ({
    ...detail,
    totalPrice: detail.totalPrice ?? multiplyPrice(detail.quantity, detail.price)
  }))
}

/** 添加出库单明细 */
function handleAddDetail() {
  inventorySelectRef.value?.open(getSelectedInventoryKeys())
}

/** 选择库存 */
function handleSelectInventory(inventories: InventorySelectRow[]) {
  if (!inventories.length) {
    return
  }
  formData.value.details = formData.value.details || []
  inventories.forEach((inventory) => {
    if (isInventorySelected(inventory)) {
      return
    }
    formData.value.details!.push(buildDetail(inventory))
  })
}

/** 判断库存是否已选择 */
function isInventorySelected(inventory: InventorySelectRow) {
  return (formData.value.details || []).some(
    (detail) => detail.skuId === inventory.skuId && detail.warehouseId === inventory.warehouseId
  )
}

/** 获得已选择的库存标识 */
function getSelectedInventoryKeys() {
  return (formData.value.details || [])
    .map((detail) =>
      detail.skuId && detail.warehouseId ? `${detail.skuId}-${detail.warehouseId}` : undefined
    )
    .filter((key): key is string => !!key)
}

/** 移除出库单明细 */
function handleRemoveDetail(index: number) {
  formData.value.details?.splice(index, 1)
}

/** 仓库变化 */
function handleWarehouseChange() {
  formData.value.details = []
}

/** 明细数量变化 */
function handleDetailQuantityChange(detail: ShipmentOrderFormDetail) {
  if (detail.price !== undefined && detail.price !== null) {
    detail.totalPrice = multiplyPrice(detail.quantity, detail.price)
    return
  }
  detail.price = dividePrice(detail.totalPrice, detail.quantity)
}

/** 明细单价变化 */
function handleDetailPriceChange(detail: ShipmentOrderFormDetail) {
  detail.totalPrice = multiplyPrice(detail.quantity, detail.price)
}

/** 明细金额变化 */
function handleDetailTotalPriceChange(detail: ShipmentOrderFormDetail) {
  detail.price = dividePrice(detail.totalPrice, detail.quantity)
}

/** 计算表格的合计行数据 */
function getDetailSummaries({
  columns,
  data
}: {
  columns: any[]
  data: WmsShipmentOrderDetailRespVO[]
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
      message.error('至少包含一条出库明细')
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
      message.error(`第 ${i + 1} 行明细出库数量必须大于 0`)
      return false
    }
    if (detail.availableQuantity !== undefined && detail.quantity > detail.availableQuantity) {
      message.error(`第 ${i + 1} 行明细出库数量不能大于可用库存`)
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
  } as WmsShipmentOrderSaveReqVO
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
      await updateShipmentOrder(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createShipmentOrder(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成出库：表单修改过则先保存，再完成 */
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
    await message.confirm('确认完成出库？完成后将更新库存。')
  } catch {
    return
  }
  formLoading.value = true
  try {
    const data = buildSubmitData()
    if (JSON.stringify(data) !== originalFormData.value) {
      await updateShipmentOrder(data)
    }
    await completeShipmentOrder(formData.value.id!)
    message.success('出库成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 作废出库单 */
async function handleCancel() {
  try {
    await message.confirm('确认作废该出库单？作废后不可恢复。')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await cancelShipmentOrder(formData.value.id!)
    message.success('作废成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    no: generateOrderNo('CK'),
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
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="92px"
    >
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="出库单号" prop="no">
            <ElInput v-model="formData.no" maxlength="64" placeholder="请输入出库单号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="出库类型" prop="type">
            <ElSelect v-model="formData.type" class="w-1/1" placeholder="请选择出库类型">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.WMS_SHIPMENT_ORDER_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="仓库" prop="warehouseId">
            <WarehouseSelect v-model="formData.warehouseId" @change="handleWarehouseChange" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="单据日期" prop="orderTime">
            <ElDatePicker
              v-model="formData.orderTime"
              class="!w-1/1"
              placeholder="请选择单据日期"
              type="date"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="客户" prop="merchantId">
            <MerchantSelect v-model="formData.merchantId" placeholder="请选择客户" customer />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="业务单号" prop="bizOrderNo">
            <ElInput v-model="formData.bizOrderNo" maxlength="64" placeholder="请输入业务单号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="16">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              maxlength="255"
              placeholder="请输入备注"
              :rows="3"
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <div class="mb-12px flex items-center justify-between">
        <span class="text-14px font-bold">出库明细</span>
        <ElTooltip content="请先选择仓库" :disabled="!!formData.warehouseId" placement="top">
          <span>
            <ElButton
              :disabled="!formData.warehouseId"
              plain
              type="primary"
              @click="handleAddDetail"
            >
              <Icon class="mr-5px" icon="ep:plus" />
              添加商品
            </ElButton>
          </span>
        </ElTooltip>
      </div>
      <ElTable
        :data="formData.details"
        :summary-method="getDetailSummaries"
        border
        empty-text="暂无商品明细"
        show-summary
      >
        <ElTableColumn label="商品信息" min-width="220">
          <template #default="scope">
            <div>{{ scope.row.itemName }}</div>
            <div v-if="scope.row.itemCode" class="text-12px text-gray-500">
              商品编号：{{ scope.row.itemCode }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="规格信息" min-width="220">
          <template #default="scope">
            <div>{{ scope.row.skuName }}</div>
            <div v-if="scope.row.skuCode" class="text-12px text-gray-500">
              规格编号：{{ scope.row.skuCode }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="可用库存" width="120">
          <template #default="scope">{{ formatQuantity(scope.row.availableQuantity) }}</template>
        </ElTableColumn>
        <ElTableColumn label="出库数量" prop="quantity" width="160">
          <template #default="scope">
            <ElInputNumber
              v-model="scope.row.quantity"
              :controls="false"
              :min="0"
              :precision="QUANTITY_PRECISION"
              class="!w-1/1"
              placeholder="数量"
              @change="handleDetailQuantityChange(scope.row)"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="单价(元)" prop="price" width="160">
          <template #default="scope">
            <ElInputNumber
              v-model="scope.row.price"
              :controls="false"
              :min="0"
              :precision="PRICE_PRECISION"
              class="!w-1/1"
              placeholder="单价"
              @change="handleDetailPriceChange(scope.row)"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="金额(元)" prop="totalPrice" width="160">
          <template #default="scope">
            <ElInputNumber
              v-model="scope.row.totalPrice"
              :controls="false"
              :min="0"
              :precision="PRICE_PRECISION"
              class="!w-1/1"
              placeholder="金额"
              @change="handleDetailTotalPriceChange(scope.row)"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="操作" width="80">
          <template #default="scope">
            <ElButton link type="danger" @click="handleRemoveDetail(scope.$index)">删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <InventorySelect
        ref="inventorySelectRef"
        :warehouse-id="formData.warehouseId"
        @change="handleSelectInventory"
      />
    </ElForm>
    <template #footer>
      <div class="flex items-center justify-between">
        <div>
          <ElButton
            v-if="isSavedPrepareOrder"
            v-hasPermi="['wms:shipment-order:complete']"
            :disabled="formLoading"
            type="success"
            @click="handleComplete"
          >
            完成出库
          </ElButton>
          <ElButton
            v-if="isSavedPrepareOrder"
            v-hasPermi="['wms:shipment-order:cancel']"
            :disabled="formLoading"
            type="danger"
            @click="handleCancel"
          >
            作废
          </ElButton>
        </div>
        <div>
          <ElButton
            v-if="isPrepareOrder"
            :disabled="formLoading"
            type="primary"
            @click="submitForm"
          >
            保存
          </ElButton>
          <ElButton @click="dialogVisible = false">取 消</ElButton>
        </div>
      </div>
    </template>
  </Dialog>
</template>
