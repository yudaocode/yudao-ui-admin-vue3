<!-- 客户详情：头部概要 -->
<script lang="ts" setup>
import type { CrmCustomerRespVO } from '@/api/crm/customer'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'CrmCustomerDetailsHeader' })
defineProps<{
  customer: Partial<CrmCustomerRespVO> // 客户信息
  loading: boolean // 加载中
}>()
</script>

<template>
  <div v-loading="loading">
    <div class="flex items-start justify-between">
      <div>
        <!-- 左上：客户基本信息 -->
        <ElCol>
          <ElRow>
            <span class="text-xl font-bold">{{ customer.name }}</span>
          </ElRow>
        </ElCol>
      </div>
      <div>
        <!-- 右上：按钮 -->
        <slot></slot>
      </div>
    </div>
  </div>
  <ContentWrap class="mt-10px">
    <ElDescriptions :column="5" direction="vertical">
      <ElDescriptionsItem label="客户级别">
        <DictTag :type="DICT_TYPE.CRM_CUSTOMER_LEVEL" :value="customer.level ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="成交状态">
        {{ customer.dealStatus ? '已成交' : '未成交' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="负责人">{{ customer.ownerUserName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(customer.createTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
