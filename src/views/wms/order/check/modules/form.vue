<!-- 盘库单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { WmsInventoryRespVO } from '@/api/wms/inventory'
import type { WmsItemSkuRespVO } from '@/api/wms/md/item/sku'
import type { WmsWarehouseRespVO } from '@/api/wms/md/warehouse'
import type { WmsCheckOrderRespVO, WmsCheckOrderSaveReqVO } from '@/api/wms/order/check'
import type { WmsCheckOrderDetailRespVO } from '@/api/wms/order/check/detail'

import { h } from 'vue'

import { getInventoryList } from '@/api/wms/inventory'
import {
  cancelCheckOrder,
  completeCheckOrder,
  createCheckOrder,
  getCheckOrder,
  updateCheckOrder
} from '@/api/wms/order/check'
import { ItemSkuSelect } from '@/views/wms/md/item/sku/components'
import { WarehouseSelect } from '@/views/wms/md/warehouse/components'
import { formatYuan } from '@/utils'
import { OrderStatusEnum, OrderUpdateStatusList } from '@/utils/constants'
import {
  dividePrice,
  formatQuantity,
  formatSumPrice,
  formatSumQuantity,
  getLossClass,
  multiplyPrice,
  PRICE_PRECISION,
  QUANTITY_PRECISION,
  roundPrice,
  sumPrice,
  sumQuantity,
  generateOrderNo
} from '@/views/wms/utils'

type CheckOrderFormDetail = Partial<WmsCheckOrderDetailRespVO> & {
  actualPrice?: number
  availableQuantity?: number
}
type CheckOrderFormData = Omit<Partial<WmsCheckOrderRespVO>, 'details'> & {
  details?: CheckOrderFormDetail[]
}
type CheckInventoryRow = WmsInventoryRespVO & { price?: number; availableQuantity?: number }

defineOptions({ name: 'WmsCheckOrderForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}盘库单`)
const formLoading = ref(false)
const originalFormData = ref('') // 表单原始数据快照，完成盘库前用来判断是否需要先保存
const warehouseDialogVisible = ref(false) // 新增盘库单前先选择仓库的弹窗
const formData = ref<CheckOrderFormData>({
  id: undefined,
  no: undefined,
  orderTime: undefined,
  status: OrderStatusEnum.PREPARE,
  warehouseId: undefined,
  remark: undefined,
  details: []
})
const formRules = reactive<FormRules>({
  no: [{ required: true, message: '盘库单号不能为空', trigger: 'blur' }],
  orderTime: [{ required: true, message: '单据日期不能为空', trigger: 'change' }],
  warehouseId: [{ required: true, message: '仓库不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const skuSelectRef = ref<InstanceType<typeof ItemSkuSelect>>()
const warehouseFormRef = ref<FormInstance>()
const warehouseFormData = reactive({
  warehouseId: undefined as number | undefined,
  warehouseName: undefined as string | undefined
})
const warehouseFormRules = reactive<FormRules>({
  warehouseId: [{ required: true, message: '仓库不能为空', trigger: 'change' }]
})

/** 计算明细盈亏数量 */
function getDifferenceQuantity(detail: CheckOrderFormDetail) {
  return Number(detail.checkQuantity || 0) - Number(detail.quantity || 0)
}

/** 计算明细账面金额 */
function getBookPrice(detail: CheckOrderFormDetail) {
  return multiplyPrice(detail.quantity, detail.price)
}

/** 计算明细实际金额 */
function getActualPrice(detail: CheckOrderFormDetail) {
  return detail.actualPrice ?? multiplyPrice(detail.checkQuantity, detail.price)
}

/** 计算明细盈亏金额 */
function getDifferencePrice(detail: CheckOrderFormDetail) {
  if (detail.price === undefined || detail.price === null) {
    return undefined
  }
  return roundPrice(getDifferenceQuantity(detail) * Number(detail.price))
}

/** 按盈亏着色渲染合计 */
function renderLossText(
  value: number | string | null | undefined,
  formatter: (value?: number | string | null) => string
) {
  return h('span', { class: getLossClass(value) }, formatter(value))
}

const totalQuantity = computed(() =>
  sumQuantity(formData.value.details || [], (detail) => getDifferenceQuantity(detail))
)
const totalPrice = computed(() =>
  sumPrice(formData.value.details || [], (detail) => getBookPrice(detail))
)
const actualPrice = computed(() =>
  sumPrice(formData.value.details || [], (detail) => getActualPrice(detail))
)
const differencePrice = computed(() => roundPrice(actualPrice.value - totalPrice.value) || 0)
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

/** 打开表单：新增时先选择仓库，编辑时加载盘库单 */
async function open(id?: number) {
  if (!id) {
    dialogVisible.value = false
    resetForm()
    warehouseDialogVisible.value = true
    warehouseFormData.warehouseId = undefined
    warehouseFormData.warehouseName = undefined
    await nextTick()
    warehouseFormRef.value?.clearValidate()
    return
  }
  dialogVisible.value = true
  resetForm()
  formData.value.id = id
  formLoading.value = true
  try {
    const order = await getCheckOrder(id)
    if (!order) {
      message.error('盘库单不存在')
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
  originalFormData.value = JSON.stringify(buildSubmitData())
}

/** 选择仓库后开始盘库 */
async function handleStartCheck() {
  // 校验表单
  const valid = await warehouseFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  warehouseDialogVisible.value = false
  dialogVisible.value = true
  resetForm()
  formData.value.warehouseId = warehouseFormData.warehouseId
  formData.value.warehouseName = warehouseFormData.warehouseName
  await nextTick()
  originalFormData.value = JSON.stringify(buildSubmitData())
}

/** 记录选中的盘库仓库 */
function handleWarehouseSelect(warehouse: WmsWarehouseRespVO | undefined) {
  warehouseFormData.warehouseName = warehouse?.name
}

/** 构建盘库明细 */
function buildDetail(inventory: CheckInventoryRow): CheckOrderFormDetail {
  return {
    id: undefined,
    itemId: inventory.itemId,
    itemCode: inventory.itemCode,
    itemName: inventory.itemName,
    unit: inventory.unit,
    skuId: inventory.skuId,
    skuCode: inventory.skuCode,
    skuName: inventory.skuName,
    inventoryId: inventory.id,
    warehouseId: inventory.warehouseId,
    warehouseName: inventory.warehouseName,
    quantity: inventory.availableQuantity,
    checkQuantity: inventory.availableQuantity,
    availableQuantity: inventory.availableQuantity,
    price: inventory.price,
    actualPrice: multiplyPrice(inventory.availableQuantity, inventory.price)
  }
}

/** 补全明细的金额 */
function normalizeDetails(details: WmsCheckOrderDetailRespVO[]) {
  return details.map((detail) => ({
    ...detail,
    actualPrice: multiplyPrice(detail.checkQuantity, detail.price)
  }))
}

/** 导入当前仓库的全部库存余额 */
async function handleImportAllInventory() {
  if (!formData.value.warehouseId) {
    message.warning('请先选择仓库')
    return
  }
  if (formData.value.details?.length) {
    await message.confirm('导入仓库库存会覆盖当前盘库明细，是否继续？')
  }
  formLoading.value = true
  try {
    const inventories = await loadWarehouseInventoryList()
    formData.value.details = inventories.map((inventory) =>
      buildDetail({ ...inventory, availableQuantity: inventory.quantity })
    )
  } finally {
    formLoading.value = false
  }
}

/** 打开盘点商品添加弹窗 */
function handleAddSkuInventory() {
  if (!formData.value.warehouseId) {
    message.warning('请先选择仓库')
    return
  }
  skuSelectRef.value?.open(getSelectedSkuIds(), { multiple: false })
}

/** 选择商品 SKU */
async function handleSelectSku(skus: WmsItemSkuRespVO[]) {
  if (!skus.length) {
    return
  }
  formLoading.value = true
  try {
    const warehouseInventoryMap = await getWarehouseInventoryMap()
    formData.value.details = formData.value.details || []
    const selectedSkuIds = new Set(getSelectedSkuIds())
    skus.forEach((sku) => {
      if (!sku.id || selectedSkuIds.has(sku.id)) {
        return
      }
      const inventory = warehouseInventoryMap.get(sku.id)
      formData.value.details!.push(
        inventory
          ? buildDetail({ ...inventory, availableQuantity: inventory.quantity })
          : buildZeroInventoryDetail(sku)
      )
      selectedSkuIds.add(sku.id)
    })
  } finally {
    formLoading.value = false
  }
}

/** 获得已选 SKU 编号 */
function getSelectedSkuIds() {
  return (formData.value.details || [])
    .map((detail) => detail.skuId)
    .filter((id): id is number => !!id)
}

/** 查询当前仓库全部库存余额 */
async function loadWarehouseInventoryList(): Promise<WmsInventoryRespVO[]> {
  return await getInventoryList({ warehouseId: formData.value.warehouseId! })
}

/** 获得当前仓库 SKU 对应库存余额 */
async function getWarehouseInventoryMap(): Promise<Map<number, WmsInventoryRespVO>> {
  const inventories = await loadWarehouseInventoryList()
  return new Map(
    inventories
      .filter((inventory) => !!inventory.skuId)
      .map((inventory) => [inventory.skuId!, inventory] as const)
  )
}

/** 构建零库存盘库明细 */
function buildZeroInventoryDetail(sku: WmsItemSkuRespVO): CheckOrderFormDetail {
  return {
    id: undefined,
    itemId: sku.itemId,
    itemCode: sku.itemCode,
    itemName: sku.itemName,
    unit: sku.unit,
    skuId: sku.id,
    skuCode: sku.code,
    skuName: sku.name,
    inventoryId: undefined,
    warehouseId: formData.value.warehouseId,
    warehouseName: formData.value.warehouseName,
    quantity: 0,
    checkQuantity: 0,
    availableQuantity: 0,
    price: sku.costPrice,
    actualPrice: 0
  }
}

/** 移除盘库单明细 */
function handleRemoveDetail(index: number) {
  formData.value.details?.splice(index, 1)
}

/** 明细实盘数量变化 */
function handleDetailCheckQuantityChange(detail: CheckOrderFormDetail) {
  if (detail.price !== undefined && detail.price !== null) {
    detail.actualPrice = multiplyPrice(detail.checkQuantity, detail.price)
    return
  }
  detail.price = dividePrice(detail.actualPrice, detail.checkQuantity)
}

/** 明细单价变化 */
function handleDetailPriceChange(detail: CheckOrderFormDetail) {
  detail.actualPrice = multiplyPrice(detail.checkQuantity, detail.price)
}

/** 明细实际金额变化 */
function handleDetailActualPriceChange(detail: CheckOrderFormDetail) {
  detail.price = dividePrice(detail.actualPrice, detail.checkQuantity)
}

/** 计算表格的合计行数据 */
function getDetailSummaries({ columns, data }: { columns: any[]; data: CheckOrderFormDetail[] }) {
  return columns.map((column, index) => {
    if (index === 0) {
      return '合计'
    }
    if (column.property === 'quantity') {
      return formatSumQuantity(data, (detail) => detail.quantity)
    }
    if (column.property === 'checkQuantity') {
      return formatSumQuantity(data, (detail) => detail.checkQuantity)
    }
    if (column.property === 'actualPrice') {
      return formatSumPrice(data, (detail) => getActualPrice(detail))
    }
    if (column.property === 'differenceQuantity') {
      return renderLossText(totalQuantity.value, formatQuantity)
    }
    if (column.property === 'differencePrice') {
      return renderLossText(differencePrice.value, formatYuan)
    }
    return ''
  })
}

/** 校验明细 */
function validateDetails(required: boolean) {
  if (!formData.value.details?.length) {
    if (required) {
      message.error('至少包含一条盘库明细')
      return false
    }
    return true
  }
  for (let i = 0; i < formData.value.details.length; i++) {
    const detail = formData.value.details[i]
    if (
      detail.checkQuantity === undefined ||
      detail.checkQuantity === null ||
      detail.checkQuantity < 0
    ) {
      message.error(`第 ${i + 1} 行明细实盘数量不能小于 0`)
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
    actualPrice: _actualPrice,
    details,
    ...order
  } = formData.value
  return {
    ...order,
    details: (details || []).map(
      ({ actualPrice: _rowActualPrice, availableQuantity: _availableQuantity, ...detail }) => detail
    )
  } as WmsCheckOrderSaveReqVO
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
      await updateCheckOrder(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createCheckOrder(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成盘库：表单修改过则先保存，再完成 */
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
    await message.confirm('确认完成盘库？完成后将更新库存。')
    formLoading.value = true
    const data = buildSubmitData()
    if (JSON.stringify(data) !== originalFormData.value) {
      await updateCheckOrder(data)
    }
    await completeCheckOrder(formData.value.id!)
    message.success('盘库成功')
    dialogVisible.value = false
    emit('success')
  } catch {
    // 用户点击确认框取消按钮、或网络异常时跳过
  } finally {
    formLoading.value = false
  }
}

/** 作废盘库单 */
async function handleCancel() {
  try {
    await message.confirm('确认作废该盘库单？作废后不可恢复。')
    formLoading.value = true
    await cancelCheckOrder(formData.value.id!)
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
    no: generateOrderNo('PK'),
    orderTime: undefined,
    status: OrderStatusEnum.PREPARE,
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
  <Dialog v-model="warehouseDialogVisible" title="选择盘库仓库" width="420px">
    <el-form
      ref="warehouseFormRef"
      :model="warehouseFormData"
      :rules="warehouseFormRules"
      label-width="80px"
    >
      <el-form-item label="仓库" prop="warehouseId">
        <WarehouseSelect v-model="warehouseFormData.warehouseId" @change="handleWarehouseSelect" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" @click="handleStartCheck">开始盘库</el-button>
      <el-button @click="warehouseDialogVisible = false">取 消</el-button>
    </template>
  </Dialog>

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
          <el-form-item label="盘库单号" prop="no">
            <el-input v-model="formData.no" maxlength="64" placeholder="请输入盘库单号" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="仓库" prop="warehouseId">
            <WarehouseSelect v-model="formData.warehouseId" disabled />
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
          <el-form-item label="实际金额">
            <el-input :model-value="formatYuan(actualPrice)" disabled />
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
        <span class="text-14px font-bold">盘库明细</span>
        <el-tooltip content="请先选择仓库" :disabled="!!formData.warehouseId" placement="top">
          <span>
            <el-button
              :disabled="!formData.warehouseId"
              plain
              type="primary"
              @click="handleImportAllInventory"
            >
              <Icon class="mr-5px" icon="ep:download" />
              导入仓库库存
            </el-button>
            <el-button
              :disabled="!formData.warehouseId"
              plain
              type="primary"
              @click="handleAddSkuInventory"
            >
              <Icon class="mr-5px" icon="ep:plus" />
              添加盘点商品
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
        <el-table-column label="商品信息" min-width="210">
          <template #default="{ row }">
            <div>{{ row.itemName }}</div>
            <div v-if="row.itemCode" class="text-12px text-gray-500">
              商品编号：{{ row.itemCode }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="规格信息" min-width="210">
          <template #default="{ row }">
            <div>{{ row.skuName }}</div>
            <div v-if="row.skuCode" class="text-12px text-gray-500">
              规格编号：{{ row.skuCode }}
            </div>
          </template>
        </el-table-column>
        <el-table-column align="right" label="账面库存" prop="quantity" width="120">
          <template #default="{ row }">{{ formatQuantity(row.quantity) }}</template>
        </el-table-column>
        <el-table-column label="单价(元)" prop="price" width="160">
          <template #default="{ row }">
            <el-input-number
              v-model="row.price"
              :controls="false"
              :min="0"
              :precision="PRICE_PRECISION"
              class="!w-1/1"
              placeholder="单价"
              @change="handleDetailPriceChange(row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="实际库存" prop="checkQuantity" width="160">
          <template #default="{ row }">
            <el-input-number
              v-model="row.checkQuantity"
              :controls="false"
              :min="0"
              :precision="QUANTITY_PRECISION"
              class="!w-1/1"
              placeholder="数量"
              @change="handleDetailCheckQuantityChange(row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="实际金额(元)" prop="actualPrice" width="160">
          <template #default="{ row }">
            <el-input-number
              v-model="row.actualPrice"
              :controls="false"
              :min="0"
              :precision="PRICE_PRECISION"
              class="!w-1/1"
              placeholder="金额"
              @change="handleDetailActualPriceChange(row)"
            />
          </template>
        </el-table-column>
        <el-table-column align="right" label="盈亏数" prop="differenceQuantity" width="120">
          <template #default="{ row }">
            <span :class="getLossClass(getDifferenceQuantity(row))">
              {{ formatQuantity(getDifferenceQuantity(row)) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column align="right" label="实际盈亏金额(元)" prop="differencePrice" width="160">
          <template #default="{ row }">
            <span :class="getLossClass(getDifferencePrice(row))">
              {{ formatYuan(getDifferencePrice(row)) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column align="center" label="操作" width="80">
          <template #default="{ $index }">
            <el-button link type="danger" @click="handleRemoveDetail($index)">删除</el-button>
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
            v-hasPermi="['wms:check-order:complete']"
            :disabled="formLoading"
            type="success"
            @click="handleComplete"
          >
            完成盘库
          </el-button>
          <el-button
            v-if="isSavedPrepareOrder"
            v-hasPermi="['wms:check-order:cancel']"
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
