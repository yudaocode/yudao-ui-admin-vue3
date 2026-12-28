<!-- 商机详情：产品清单 -->
<script lang="ts" setup>
import type { CrmBusinessRespVO } from '@/api/crm/business'

import { formatPercent, formatYuan, yuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const { business } = defineProps<{
  business: Partial<CrmBusinessRespVO>
}>()
</script>

<template>
  <ContentWrap>
    <ElTable :data="business.products" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn
        align="center"
        label="产品名称"
        fixed="left"
        prop="productName"
        min-width="160"
      >
        <template #default="scope">
          {{ scope.row.productName }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="产品条码" align="center" prop="productNo" min-width="120" />
      <ElTableColumn align="center" label="产品单位" prop="productUnit" min-width="160">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.CRM_PRODUCT_UNIT" :value="row.productUnit" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="产品价格（元）"
        align="center"
        prop="productPrice"
        min-width="140"
        :formatter="yuanFormatter"
      />
      <ElTableColumn
        label="商机价格（元）"
        align="center"
        prop="businessPrice"
        min-width="140"
        :formatter="yuanFormatter"
      />
      <ElTableColumn
        align="center"
        label="数量"
        prop="count"
        min-width="100px"
        :formatter="yuanFormatter"
      />
      <ElTableColumn
        label="合计金额（元）"
        align="center"
        prop="totalPrice"
        min-width="140"
        :formatter="yuanFormatter"
      />
    </ElTable>
    <ElRow class="mt-10px" justify="end">
      <ElCol :span="3"> 整单折扣：{{ formatPercent(business.discountPercent) }}% </ElCol>
      <ElCol :span="4"> 产品总金额：{{ formatYuan(business.totalProductPrice) }} 元 </ElCol>
    </ElRow>
  </ContentWrap>
</template>
