<!-- 产品详情：头部概要 -->
<script lang="ts" setup>
import type { CrmProductRespVO } from '@/api/crm/product'

import { erpPriceInputFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { ProductForm } from '@/views/crm/product/components'

const { product } = defineProps<{ product: CrmProductRespVO }>()
const emit = defineEmits<{ refresh: [] }>()

const formRef = ref<InstanceType<typeof ProductForm>>()

/** 编辑产品 */
function handleEdit() {
  formRef.value?.open('update', product.id)
}
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <el-col>
          <el-row>
            <span class="text-xl font-bold">{{ product.name }}</span>
          </el-row>
        </el-col>
      </div>
      <div>
        <!-- 右上：按钮 -->
        <el-button @click="handleEdit" v-hasPermi="['crm:product:update']"> 编辑 </el-button>
      </div>
    </div>
  </div>
  <ContentWrap class="mt-10px">
    <el-descriptions :column="5" direction="vertical">
      <el-descriptions-item label="产品类别">{{ product.categoryName }}</el-descriptions-item>
      <el-descriptions-item label="产品单位">
        <DictTag :type="DICT_TYPE.CRM_PRODUCT_UNIT" :value="product.unit ?? ''" />
      </el-descriptions-item>
      <el-descriptions-item label="产品价格">
        {{ erpPriceInputFormatter(product.price) }} 元
      </el-descriptions-item>
      <el-descriptions-item label="产品编码">{{ product.no }}</el-descriptions-item>
    </el-descriptions>
  </ContentWrap>
  <!-- 表单弹窗 -->
  <ProductForm ref="formRef" @success="emit('refresh')" />
</template>
