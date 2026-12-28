<!-- 产品详情：详细资料 -->
<script lang="ts" setup>
import type { CrmProductRespVO } from '@/api/crm/product'

import { formatYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const { product } = defineProps<{
  product: Partial<CrmProductRespVO>
}>()

const activeNames = ref(['basicInfo'])
</script>

<template>
  <ContentWrap>
    <ElCollapse v-model="activeNames">
      <ElCollapseItem name="basicInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="产品名称">{{ product.name }}</ElDescriptionsItem>
          <ElDescriptionsItem label="产品编码">{{ product.no }}</ElDescriptionsItem>
          <ElDescriptionsItem label="价格"> {{ formatYuan(product.price) }} 元 </ElDescriptionsItem>
          <ElDescriptionsItem label="产品描述">{{ product.description }}</ElDescriptionsItem>
          <ElDescriptionsItem label="产品类型">{{ product.categoryName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="是否上下架">
            <DictTag :type="DICT_TYPE.CRM_PRODUCT_STATUS" :value="product.status ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="单位">
            <DictTag :type="DICT_TYPE.CRM_PRODUCT_UNIT" :value="product.unit ?? ''" />
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
