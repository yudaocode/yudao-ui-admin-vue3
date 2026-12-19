<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { getStockByProductAndWarehouse, getStockCount } from '@/api/erp/stock/stock'
import { getWarehouseSimpleList } from '@/api/erp/stock/warehouse'
import { formatYuan, multiplyAmount, percentToRatio, getSumValue, formatCount } from '@/utils'

const props = defineProps<{
  items: any[]
  disabled?: boolean
}>()

const message = useMessage()

const formLoading = ref(false)
const formData = ref<any[]>([])
const formRules = reactive<FormRules>({
  warehouseId: [{ required: true, message: '仓库不能为空', trigger: 'blur' }],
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
  ],
  productPrice: [{ required: true, message: '产品单价不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const warehouseList = ref<ErpWarehouseRespVO[]>([])
const defaultWarehouse = ref<ErpWarehouseRespVO>()

watch(
  () => props.items,
  async (val) => {
    val.forEach((item) => {
      // 订单项带出的 stockCount 是产品总库存，回填默认仓库后改按该仓库加载
      if (item.warehouseId == null && defaultWarehouse.value) {
        item.warehouseId = defaultWarehouse.value.id
        setStockCount(item)
      } else if (item.stockCount == null && item.warehouseId != null) {
        setStockCount(item)
      }
    })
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
      item.totalProductPrice = multiplyAmount(item.productPrice, item.count)
      item.taxPrice = multiplyAmount(item.totalProductPrice, percentToRatio(item.taxPercent))
      if (item.totalProductPrice != null) {
        item.totalPrice = item.totalProductPrice + (item.taxPrice || 0)
      } else {
        item.totalPrice = undefined
      }
    })
  },
  { deep: true }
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
    if (['count', 'totalProductPrice', 'taxPrice', 'totalPrice'].includes(column.property)) {
      const sum = getSumValue(data.map((item) => Number(item[column.property])))
      sums[index] = column.property === 'count' ? formatCount(sum) : formatYuan(sum)
    } else {
      sums[index] = ''
    }
  })

  return sums
}

/** 移除采购入库项 */
function handleRemove(index: number) {
  formData.value.splice(index, 1)
}

/** 加载库存 */
async function setStockCount(row: any) {
  if (!row.productId) {
    return
  }
  const count =
    row.warehouseId == null
      ? await getStockCount(row.productId)
      : (await getStockByProductAndWarehouse(row.productId, row.warehouseId))?.count
  row.stockCount = count || 0
}

/** 校验采购入库项 */
async function validate() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return false
  }
  // 产品单位随采购订单项带出且不可编辑，缺失时提示到行
  const index = formData.value.findIndex((item) => !item.productUnitId)
  if (index !== -1) {
    message.error(`第 ${index + 1} 行：产品单位不能为空`)
    return false
  }
  return true
}

/** 初始化 */
onMounted(async () => {
  warehouseList.value = await getWarehouseSimpleList()
  defaultWarehouse.value = warehouseList.value.find((item) => item.defaultStatus)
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
      <el-table-column label="仓库名称" min-width="125">
        <template #default="{ row, $index }">
          <el-form-item
            :prop="`${$index}.warehouseId`"
            :rules="formRules.warehouseId"
            class="mb-0px!"
          >
            <el-select
              v-model="row.warehouseId"
              clearable
              filterable
              placeholder="请选择仓库"
              @change="setStockCount(row)"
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
        <template #default="{ row }">
          <el-form-item class="mb-0px!">
            <el-input disabled v-model="row.productName" />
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
      <el-table-column
        label="原数量"
        fixed="right"
        min-width="80"
        v-if="formData[0]?.totalCount != null"
      >
        <template #default="{ row }">
          <el-form-item class="mb-0px!">
            <el-input disabled v-model="row.totalCount" :formatter="formatCount" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column
        label="已入库"
        fixed="right"
        min-width="80"
        v-if="formData[0]?.inCount != null"
      >
        <template #default="{ row }">
          <el-form-item class="mb-0px!">
            <el-input disabled v-model="row.inCount" :formatter="formatCount" />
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
          <el-form-item
            :prop="`${$index}.productPrice`"
            :rules="formRules.productPrice"
            class="mb-0px!"
          >
            <el-input-number
              v-model="row.productPrice"
              controls-position="right"
              :min="0"
              :precision="2"
              class="!w-100%"
            />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="金额" prop="totalProductPrice" fixed="right" min-width="100">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.totalProductPrice`" class="mb-0px!">
            <el-input disabled v-model="row.totalProductPrice" :formatter="formatYuan" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="税率（%）" fixed="right" min-width="115">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.taxPercent`" class="mb-0px!">
            <el-input-number
              v-model="row.taxPercent"
              controls-position="right"
              :min="0"
              :precision="2"
              class="!w-100%"
            />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="税额" prop="taxPrice" fixed="right" min-width="120">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.taxPrice`" class="mb-0px!">
            <el-form-item :prop="`${$index}.taxPrice`" class="mb-0px!">
              <el-input disabled v-model="row.taxPrice" :formatter="formatYuan" />
            </el-form-item>
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="税额合计" prop="totalPrice" fixed="right" min-width="100">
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
          <el-button :disabled="formData.length === 1" @click="handleRemove($index)" link>
            —
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-form>
</template>
