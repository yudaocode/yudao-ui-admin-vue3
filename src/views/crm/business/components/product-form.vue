<!-- 商机表单：产品清单子表 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CrmProductRespVO } from '@/api/crm/product'

import { getSimpleProductList } from '@/api/crm/product'
import { formatYuan, multiplyAmount } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

type BusinessProduct = {
  id?: number
  productId?: number
  productUnit?: number
  productNo?: string
  productPrice?: number
  businessPrice?: number
  count?: number
  totalPrice?: number
}

const props = defineProps<{
  products: BusinessProduct[]
  disabled: boolean
}>()

const formLoading = ref(false)
const formData = ref<BusinessProduct[]>([])
const formRules = reactive({
  productId: [{ required: true, message: '产品不能为空', trigger: 'blur' }],
  businessPrice: [{ required: true, message: '售价不能为空', trigger: 'blur' }],
  count: [{ required: true, message: '产品数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const productList = ref<CrmProductRespVO[]>([])

watch(
  () => props.products,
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
    val.forEach((item) => {
      if (item.businessPrice != null && item.count != null) {
        item.totalPrice = multiplyAmount(item.businessPrice, item.count)
      } else {
        item.totalPrice = undefined
      }
    })
  },
  { deep: true }
)

/** 添加产品 */
function handleAdd() {
  const row = {
    id: undefined,
    productId: undefined,
    productUnit: undefined, // 产品单位
    productNo: undefined, // 产品条码
    productPrice: undefined, // 产品价格
    businessPrice: undefined,
    count: 1
  }
  formData.value.push(row)
}

/** 移除产品 */
function handleRemove(index: number) {
  formData.value.splice(index, 1)
}

/** 切换产品：带出单位、条码、价格，售价默认取产品价格 */
function handleProductChange(productId: number, row: BusinessProduct) {
  const product = productList.value.find((item) => item.id === productId)
  if (product) {
    row.productUnit = product.unit
    row.productNo = product.no
    row.productPrice = product.price
    row.businessPrice = product.price
  }
}

/** 表单校验 */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

/** 初始化 */
onMounted(async () => {
  productList.value = await getSimpleProductList()
})

defineExpose({ validate })
</script>

<template>
  <ElForm
    ref="formRef"
    :model="formData"
    :rules="formRules"
    v-loading="formLoading"
    label-width="0px"
    :inline-message="true"
    :disabled="disabled"
  >
    <ElTable :data="formData" class="-mt-10px">
      <ElTableColumn label="序号" type="index" align="center" width="60" />
      <ElTableColumn label="产品名称" min-width="180">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.productId`" :rules="formRules.productId" class="mb-0px!">
            <ElSelect
              v-model="row.productId"
              clearable
              filterable
              @change="handleProductChange($event, row)"
              placeholder="请选择产品"
            >
              <ElOption
                v-for="item in productList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="条码" min-width="150">
        <template #default="{ row }">
          <ElFormItem class="mb-0px!">
            <ElInput disabled v-model="row.productNo" />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="单位" min-width="80">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.CRM_PRODUCT_UNIT" :value="row.productUnit" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="价格（元）" min-width="120">
        <template #default="{ row }">
          <ElFormItem class="mb-0px!">
            <ElInput disabled v-model="row.productPrice" :formatter="formatYuan" />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="售价（元）" fixed="right" min-width="140">
        <template #default="{ row, $index }">
          <ElFormItem
            :prop="`${$index}.businessPrice`"
            :rules="formRules.businessPrice"
            class="mb-0px!"
          >
            <ElInputNumber
              v-model="row.businessPrice"
              controls-position="right"
              :min="0.001"
              :precision="2"
              class="!w-100%"
            />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="数量" prop="count" fixed="right" min-width="120">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.count`" :rules="formRules.count" class="mb-0px!">
            <ElInputNumber
              v-model="row.count"
              controls-position="right"
              :min="0.001"
              :precision="3"
              class="!w-100%"
            />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="合计" prop="totalPrice" fixed="right" min-width="140">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.totalPrice`" class="mb-0px!">
            <ElInput disabled v-model="row.totalPrice" :formatter="formatYuan" />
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
    <ElButton @click="handleAdd" round>+ 添加产品</ElButton>
  </ElRow>
</template>
