<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { getProductSimpleList } from '@/api/erp/product/product'
import { getStockByProductAndWarehouse } from '@/api/erp/stock/stock'
import { getWarehouseSimpleList } from '@/api/erp/stock/warehouse'
import { formatYuan, multiplyAmount, getSumValue, formatCount } from '@/utils'

const props = defineProps<{
  items: any[]
  disabled?: boolean
}>()
const emit = defineEmits<{ import: [] }>()

const formLoading = ref(false)
const formData = ref<any[]>([])
const formRules = reactive<FormRules>({
  inId: [{ required: true, message: '调度编号不能为空', trigger: 'blur' }],
  fromWarehouseId: [{ required: true, message: '调出仓库不能为空', trigger: 'blur' }],
  toWarehouseId: [{ required: true, message: '调入仓库不能为空', trigger: 'blur' }],
  productId: [{ required: true, message: '产品不能为空', trigger: 'blur' }],
  count: [
    { required: true, message: '产品数量不能为空', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (Number(value) > 0) {
          callback()
        } else {
          callback(new Error('产品数量必须大于 0'))
        }
      },
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()
const productList = ref<ErpProductRespVO[]>([])
const warehouseList = ref<ErpWarehouseRespVO[]>([])
const defaultWarehouse = ref<ErpWarehouseRespVO>()

watch(
  () => props.items,
  async (val) => {
    formData.value = val
  },
  { immediate: true }
)

watch(
  () => formData.value,
  (val) => {
    if (!val || val.length === 0) {
      return
    }
    // 循环处理
    val.forEach((item) => {
      item.totalPrice = multiplyAmount(item.productPrice, item.count)
    })
  },
  { deep: true }
)

/** 合计 */
function getSummaries(param: SummaryMethodProps) {
  const { columns, data } = param
  const sums: string[] = []
  columns.forEach((column, index) => {
    if (index === 0) {
      sums[index] = '合计'
      return
    }
    if (['count', 'totalPrice'].includes(column.property)) {
      const sum = getSumValue(data.map((item) => Number(item[column.property])))
      sums[index] = column.property === 'count' ? formatCount(sum) : formatYuan(sum)
    } else {
      sums[index] = ''
    }
  })

  return sums
}

/** 添加库存调拨项 */
function handleAdd() {
  const row = {
    id: undefined,
    fromWarehouseId: defaultWarehouse.value?.id,
    toWarehouseId: undefined,
    productId: undefined,
    productUnitName: undefined,
    productBarCode: undefined,
    productPrice: undefined,
    stockCount: undefined,
    count: 1,
    totalPrice: undefined,
    remark: undefined
  }
  formData.value.push(row)
}

/** 移除库存调拨项 */
function handleRemove(index: number) {
  formData.value.splice(index, 1)
}

/** 处理仓库变更 */
function onChangeWarehouse(_warehouseId: number | undefined, row) {
  setStockCount(row)
}

/** 处理产品变更 */
function onChangeProduct(productId: number | undefined, row) {
  const product = productList.value.find((item) => item.id === productId)
  if (product) {
    row.productUnitName = product.unitName
    row.productBarCode = product.barCode
    row.productPrice = product.minPrice
  }
  setStockCount(row)
}

/** 加载库存 */
async function setStockCount(row) {
  if (!row.productId || !row.fromWarehouseId) {
    return
  }
  const stock = await getStockByProductAndWarehouse(row.productId, row.fromWarehouseId)
  row.stockCount = stock ? stock.count : 0
}

/** 校验库存调拨项 */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

/** 初始化 */
onMounted(async () => {
  productList.value = await getProductSimpleList()
  warehouseList.value = await getWarehouseSimpleList()
  defaultWarehouse.value = warehouseList.value.find((item) => item.defaultStatus)
  // 默认添加一个
  if (formData.value.length === 0) {
    handleAdd()
  }
})

defineExpose({ validate })
</script>

<template>
  <el-form
    ref="formRef"
    :model="formData"
    :rules="formRules"
    v-loading="formLoading"
    label-width="0px"
    :inline-message="true"
    :disabled="disabled"
  >
    <el-table :data="formData" show-summary :summary-method="getSummaries" class="-mt-10px">
      <el-table-column label="序号" type="index" align="center" width="60" />
      <el-table-column label="调出仓库" min-width="125">
        <template #default="{ row, $index }">
          <el-form-item
            :prop="`${$index}.fromWarehouseId`"
            :rules="formRules.fromWarehouseId"
            class="mb-0px!"
          >
            <el-select
              v-model="row.fromWarehouseId"
              clearable
              filterable
              placeholder="请选择调出仓库"
              @change="onChangeWarehouse($event, row)"
            >
              <el-option
                v-for="item in warehouseList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="调入仓库" min-width="125">
        <template #default="{ row, $index }">
          <el-form-item
            :prop="`${$index}.toWarehouseId`"
            :rules="formRules.toWarehouseId"
            class="mb-0px!"
          >
            <el-select
              v-model="row.toWarehouseId"
              clearable
              filterable
              placeholder="请选择调入仓库"
            >
              <el-option
                v-for="item in warehouseList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="产品名称" min-width="180">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.productId`" :rules="formRules.productId" class="mb-0px!">
            <el-select
              v-model="row.productId"
              clearable
              filterable
              @change="onChangeProduct($event, row)"
              placeholder="请选择产品"
            >
              <el-option
                v-for="item in productList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="库存" min-width="100">
        <template #default="{ row }">
          <el-form-item class="mb-0px!">
            <el-input disabled v-model="row.stockCount" :formatter="formatCount" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="条码" min-width="150">
        <template #default="{ row }">
          <el-form-item class="mb-0px!">
            <el-input disabled v-model="row.productBarCode" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="单位" min-width="80">
        <template #default="{ row }">
          <el-form-item class="mb-0px!">
            <el-input disabled v-model="row.productUnitName" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="数量" prop="count" fixed="right" min-width="140">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.count`" :rules="formRules.count" class="mb-0px!">
            <el-input-number
              v-model="row.count"
              controls-position="right"
              :min="0.001"
              :precision="3"
              class="!w-100%"
            />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="产品单价" fixed="right" min-width="120">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.productPrice`" class="mb-0px!">
            <el-input-number
              v-model="row.productPrice"
              controls-position="right"
              :min="0.01"
              :precision="2"
              class="!w-100%"
            />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="合计金额" prop="totalPrice" fixed="right" min-width="100">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.totalPrice`" class="mb-0px!">
            <el-input disabled v-model="row.totalPrice" :formatter="formatYuan" />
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
    <el-button @click="handleAdd" round>+ 添加调度产品</el-button>
    <el-button @click="emit('import')" round v-hasPermi="['erp:stock-move:create']">
      <Icon icon="ep:upload" class="mr-5px" /> 导入明细
    </el-button>
  </el-row>
</template>
