<!-- 产品详情：详细资料 -->
<script lang="ts" setup>
import type { CrmProductRespVO } from '@/api/crm/product'

import { erpPriceInputFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const { product } = defineProps<{
  product: CrmProductRespVO
}>()

const activeNames = ref(['basicInfo'])
</script>

<template>
  <ContentWrap>
    <el-collapse v-model="activeNames">
      <el-collapse-item name="basicInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <el-descriptions :column="4">
          <el-descriptions-item label="产品名称">{{ product.name }}</el-descriptions-item>
          <el-descriptions-item label="产品编码">{{ product.no }}</el-descriptions-item>
          <el-descriptions-item label="价格">
            {{ erpPriceInputFormatter(product.price) }} 元
          </el-descriptions-item>
          <el-descriptions-item label="产品描述">{{ product.description }}</el-descriptions-item>
          <el-descriptions-item label="产品类型">{{ product.categoryName }}</el-descriptions-item>
          <el-descriptions-item label="是否上下架">
            <DictTag :type="DICT_TYPE.CRM_PRODUCT_STATUS" :value="product.status" />
          </el-descriptions-item>
          <el-descriptions-item label="单位">
            <DictTag :type="DICT_TYPE.CRM_PRODUCT_UNIT" :value="product.unit ?? ''" />
          </el-descriptions-item>
        </el-descriptions>
      </el-collapse-item>
    </el-collapse>
  </ContentWrap>
</template>
