<!-- 移库单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { WmsMovementOrderRespVO, WmsMovementOrderSaveReqVO } from '@/api/wms/order/movement'
import type { WmsMovementOrderDetailRespVO } from '@/api/wms/order/movement/detail'
import type { InventorySelectRow } from '@/views/wms/inventory/components'

import {
  cancelMovementOrder,
  completeMovementOrder,
  createMovementOrder,
  getMovementOrder,
  updateMovementOrder
} from '@/api/wms/order/movement'
import { InventorySelect } from '@/views/wms/inventory/components'
import { WarehouseSelect } from '@/views/wms/md/warehouse/components'
import { OrderStatusEnum, OrderUpdateStatusList } from '@/utils/constants'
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

type MovementOrderFormDetail = Partial<WmsMovementOrderDetailRespVO> & {
  availableQuantity?: number
}
type MovementOrderFormData = Omit<Partial<WmsMovementOrderRespVO>, 'details'> & {
  details?: MovementOrderFormDetail[]
}

defineOptions({ name: 'WmsMovementOrderForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}移库单`)
const formLoading = ref(false)
const originalFormData = ref('') // 表单原始数据快照，完成移库前用来判断是否需要先保存
const formData = ref<MovementOrderFormData>({
  id: undefined,
  no: undefined,
  orderTime: undefined,
  status: OrderStatusEnum.PREPARE,
  sourceWarehouseId: undefined,
  targetWarehouseId: undefined,
  remark: undefined,
  details: []
})
const formRules = reactive<FormRules>({
  no: [{ required: true, message: '移库单号不能为空', trigger: 'blur' }],
  orderTime: [{ required: true, message: '单据日期不能为空', trigger: 'change' }],
  sourceWarehouseId: [{ required: true, message: '来源仓库不能为空', trigger: 'change' }],
  targetWarehouseId: [{ required: true, message: '目标仓库不能为空', trigger: 'change' }]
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
const canAddDetail = computed(
  () => !!formData.value.sourceWarehouseId && !!formData.value.targetWarehouseId
)

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const order = await getMovementOrder(id)
      if (!order) {
        message.error('移库单不存在')
        dialogVisible.value = false
        return
      }
      formData.value = { ...order, details: normalizeDetails(order.details || []) }
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  originalFormData.value = JSON.stringify(buildSubmitData())
}

/** 构建移库明细 */
function buildDetail(inventory: InventorySelectRow): MovementOrderFormDetail {
  return {
    id: undefined,
    itemId: inventory.itemId,
    itemCode: inventory.itemCode,
    itemName: inventory.itemName,
    unit: inventory.unit,
    skuId: inventory.skuId,
    skuCode: inventory.skuCode,
    skuName: inventory.skuName,
    sourceWarehouseId: inventory.warehouseId,
    sourceWarehouseName: inventory.warehouseName,
    targetWarehouseId: formData.value.targetWarehouseId,
    quantity: undefined,
    availableQuantity: inventory.availableQuantity,
    price: undefined,
    totalPrice: undefined
  }
}

/** 补全明细的金额 */
function normalizeDetails(details: WmsMovementOrderDetailRespVO[]) {
  return details.map((detail) => ({
    ...detail,
    totalPrice: detail.totalPrice ?? multiplyPrice(detail.quantity, detail.price)
  }))
}

/** 添加移库单明细 */
function handleAddDetail() {
  if (!canAddDetail.value) {
    return
  }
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
    (detail) =>
      detail.skuId === inventory.skuId && detail.sourceWarehouseId === inventory.warehouseId
  )
}

/** 获得已选择的库存标识 */
function getSelectedInventoryKeys() {
  return (formData.value.details || [])
    .map((detail) =>
      detail.skuId && detail.sourceWarehouseId
        ? `${detail.skuId}-${detail.sourceWarehouseId}`
        : undefined
    )
    .filter((key): key is string => !!key)
}

/** 移除移库单明细 */
function handleRemoveDetail(index: number) {
  formData.value.details?.splice(index, 1)
}

/** 来源仓库变化 */
function handleSourceWarehouseChange() {
  formData.value.details = []
}

/** 目标仓库变化 */
function handleTargetWarehouseChange() {
  refreshTargetToDetails()
}

/** 把目标仓库同步到全部明细 */
function refreshTargetToDetails() {
  const details = formData.value.details || []
  details.forEach((detail) => {
    detail.targetWarehouseId = formData.value.targetWarehouseId as number
  })
}

/** 明细数量变化 */
function handleDetailQuantityChange(detail: MovementOrderFormDetail) {
  if (detail.price !== undefined && detail.price !== null) {
    detail.totalPrice = multiplyPrice(detail.quantity, detail.price)
    return
  }
  detail.price = dividePrice(detail.totalPrice, detail.quantity)
}

/** 明细单价变化 */
function handleDetailPriceChange(detail: MovementOrderFormDetail) {
  detail.totalPrice = multiplyPrice(detail.quantity, detail.price)
}

/** 明细金额变化 */
function handleDetailTotalPriceChange(detail: MovementOrderFormDetail) {
  detail.price = dividePrice(detail.totalPrice, detail.quantity)
}

/** 计算表格的合计行数据 */
function getDetailSummaries({
  columns,
  data
}: {
  columns: any[]
  data: WmsMovementOrderDetailRespVO[]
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
  if (formData.value.sourceWarehouseId === formData.value.targetWarehouseId) {
    message.error('来源仓库和目标仓库不能相同')
    return false
  }
  if (!formData.value.details?.length) {
    if (required) {
      message.error('至少包含一条移库明细')
      return false
    }
    return true
  }
  for (let i = 0; i < formData.value.details.length; i++) {
    const detail = formData.value.details[i]
    if (!detail.quantity || detail.quantity <= 0) {
      message.error(`第 ${i + 1} 行明细移库数量必须大于 0`)
      return false
    }
    if (detail.availableQuantity !== undefined && detail.quantity > detail.availableQuantity) {
      message.error(`第 ${i + 1} 行明细移库数量不能大于可用库存`)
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
  } as WmsMovementOrderSaveReqVO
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
  formLoading.value = true
  try {
    // 提交请求
    const data = buildSubmitData()
    if (formData.value.id) {
      await updateMovementOrder(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createMovementOrder(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成移库：表单修改过则先保存，再完成 */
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
    await message.confirm('确认完成移库？完成后将更新库存。')
    formLoading.value = true
    const data = buildSubmitData()
    if (JSON.stringify(data) !== originalFormData.value) {
      await updateMovementOrder(data)
    }
    await completeMovementOrder(formData.value.id!)
    message.success('移库成功')
    dialogVisible.value = false
    emit('success')
  } catch {
    // 用户点击确认框取消按钮、或网络异常时跳过
  } finally {
    formLoading.value = false
  }
}

/** 作废移库单 */
async function handleCancel() {
  try {
    await message.confirm('确认作废该移库单？作废后不可恢复。')
    formLoading.value = true
    await cancelMovementOrder(formData.value.id!)
    message.success('作废成功')
    dialogVisible.value = false
    emit('success')
  } catch {
    // 用户点击确认框取消按钮、或网络异常时跳过
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    no: generateOrderNo('YK'),
    orderTime: undefined,
    status: OrderStatusEnum.PREPARE,
    sourceWarehouseId: undefined,
    targetWarehouseId: undefined,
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
      label-width="98px"
    >
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="移库单号" prop="no">
            <ElInput v-model="formData.no" maxlength="64" placeholder="请输入移库单号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="来源仓库" prop="sourceWarehouseId">
            <WarehouseSelect
              v-model="formData.sourceWarehouseId"
              @change="handleSourceWarehouseChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="目标仓库" prop="targetWarehouseId">
            <WarehouseSelect
              v-model="formData.targetWarehouseId"
              @change="handleTargetWarehouseChange"
            />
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
        <span class="text-14px font-bold">移库明细</span>
        <ElTooltip content="请先选择来源仓库和目标仓库" :disabled="canAddDetail" placement="top">
          <span>
            <ElButton :disabled="!canAddDetail" plain type="primary" @click="handleAddDetail">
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
        <ElTableColumn label="商品信息" min-width="210">
          <template #default="{ row }">
            <div>{{ row.itemName }}</div>
            <div v-if="row.itemCode" class="text-12px text-gray-500">
              商品编号：{{ row.itemCode }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="规格信息" min-width="210">
          <template #default="{ row }">
            <div>{{ row.skuName }}</div>
            <div v-if="row.skuCode" class="text-12px text-gray-500">
              规格编号：{{ row.skuCode }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="可用库存" width="120">
          <template #default="{ row }">{{ formatQuantity(row.availableQuantity) }}</template>
        </ElTableColumn>
        <ElTableColumn label="移库数量" prop="quantity" width="160">
          <template #default="{ row }">
            <ElInputNumber
              v-model="row.quantity"
              :controls="false"
              :min="0"
              :precision="QUANTITY_PRECISION"
              class="!w-1/1"
              placeholder="数量"
              @change="handleDetailQuantityChange(row)"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="单价(元)" prop="price" width="160">
          <template #default="{ row }">
            <ElInputNumber
              v-model="row.price"
              :controls="false"
              :min="0"
              :precision="PRICE_PRECISION"
              class="!w-1/1"
              placeholder="单价"
              @change="handleDetailPriceChange(row)"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="金额(元)" prop="totalPrice" width="160">
          <template #default="{ row }">
            <ElInputNumber
              v-model="row.totalPrice"
              :controls="false"
              :min="0"
              :precision="PRICE_PRECISION"
              class="!w-1/1"
              placeholder="金额"
              @change="handleDetailTotalPriceChange(row)"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="操作" width="80">
          <template #default="{ $index }">
            <ElButton link type="danger" @click="handleRemoveDetail($index)">删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <InventorySelect
        ref="inventorySelectRef"
        :warehouse-id="formData.sourceWarehouseId"
        @change="handleSelectInventory"
      />
    </ElForm>
    <template #footer>
      <div class="flex items-center justify-between">
        <div>
          <ElButton
            v-if="isSavedPrepareOrder"
            v-hasPermi="['wms:movement-order:complete']"
            :disabled="formLoading"
            type="success"
            @click="handleComplete"
          >
            完成移库
          </ElButton>
          <ElButton
            v-if="isSavedPrepareOrder"
            v-hasPermi="['wms:movement-order:cancel']"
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
